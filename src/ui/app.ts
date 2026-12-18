import type { Engine, Vec2, World } from "../sim/types";
import { computeIndicators, type Indicators } from "./indicators";
import { pointsAlong, screenToWorld } from "./input";
import { createLoop } from "./loop";
import { createRenderer } from "./renderer";
import {
  buildEmptyScene,
  buildTwoPassagesScene,
  type SceneSettings,
} from "./scenes";

type Tool = "food" | "wall" | "eraser";

const TOOLS: { id: Tool; label: string }[] = [
  { id: "food", label: "Comida" },
  { id: "wall", label: "Parede" },
  { id: "eraser", label: "Borracha" },
];
const SPEEDS = [1, 2, 4];
const BRUSH_RADIUS = 12;
const FOOD_PER_CLICK = 100;

const INDICATOR_LABELS: Record<keyof Indicators, string> = {
  foodInNest: "Comida no ninho",
  ants: "Formigas",
  carrying: "Carregando comida",
  foodLeft: "Comida no mapa",
};

/**
 * Monta a interface dentro de `root` e põe a colônia para rodar. Recebe o motor
 * pelo contrato, então tanto faz se é o de verdade ou o de mentira.
 */
export function createApp(
  root: HTMLElement,
  engine: Engine,
  settings: SceneSettings,
): void {
  root.className = "app";
  root.innerHTML = `
    <header class="app-header">
      <h1>Colônia de formigas</h1>
      <p class="hint">Escolha uma ferramenta e clique ou arraste no mapa.</p>
    </header>
    <div class="toolbar">
      <div class="group" role="group" aria-label="Ferramenta">
        ${TOOLS.map((t) => `<button type="button" data-tool="${t.id}">${t.label}</button>`).join("")}
      </div>
      <label class="toggle"><input type="checkbox" data-trails checked /> Mostrar rastros</label>
      <div class="group">
        <button type="button" data-pause>Pausar</button>
        ${SPEEDS.map((s) => `<button type="button" data-speed="${s}">${s}×</button>`).join("")}
      </div>
      <div class="group">
        <button type="button" data-scene="two-passages">Cena: parede com duas passagens</button>
        <button type="button" data-scene="empty">Reiniciar</button>
      </div>
    </div>
    <canvas class="world" width="${settings.width}" height="${settings.height}"></canvas>
    <dl class="indicators">
      ${Object.entries(INDICATOR_LABELS)
        .map(
          ([key, label]) =>
            `<div><dt>${label}</dt><dd data-indicator="${key}">0</dd></div>`,
        )
        .join("")}
    </dl>
    <p class="legend">
      <span class="swatch ant"></span>Formiga explorando
      <span class="swatch carrying"></span>Formiga com comida
      <span class="swatch to-food"></span>Rastro até a comida
      <span class="swatch to-home"></span>Rastro até o ninho
    </p>
  `;

  const canvas = query<HTMLCanvasElement>(root, "canvas");
  // Em telas com zoom (125%, 150%, retina) o canvas ganha mais pixels por
  // unidade do mundo; o tamanho na página continua o mesmo.
  const pixelRatio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(settings.width * pixelRatio);
  canvas.height = Math.round(settings.height * pixelRatio);
  canvas.style.width = `${settings.width}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("O navegador não conseguiu criar o canvas 2D.");
  const draw = createRenderer(ctx, pixelRatio);

  let world: World = buildEmptyScene(engine, settings);
  let tool: Tool = "food";
  let showPheromone = true;
  let hover: Vec2 | undefined;
  let lastPaint: Vec2 | undefined;

  const loop = createLoop(
    () => engine.step(world),
    () => {
      const painting = tool !== "food";
      draw(world, {
        showPheromone,
        brush:
          painting && hover
            ? {
                position: hover,
                radius: BRUSH_RADIUS,
                erasing: tool === "eraser",
              }
            : undefined,
      });
      updateIndicators();
    },
  );

  // --- Ferramentas -------------------------------------------------------
  const toolButtons = root.querySelectorAll<HTMLButtonElement>("[data-tool]");
  function selectTool(next: Tool): void {
    tool = next;
    toolButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tool === next)),
    );
    canvas.dataset.tool = next;
  }
  toolButtons.forEach((b) =>
    b.addEventListener("click", () => selectTool(b.dataset.tool as Tool)),
  );
  selectTool(tool);

  query<HTMLInputElement>(root, "[data-trails]").addEventListener(
    "change",
    (e) => {
      showPheromone = (e.target as HTMLInputElement).checked;
    },
  );

  // --- Tempo -------------------------------------------------------------
  const pauseButton = query<HTMLButtonElement>(root, "[data-pause]");
  pauseButton.addEventListener("click", () => {
    loop.paused = !loop.paused;
    pauseButton.textContent = loop.paused ? "Continuar" : "Pausar";
  });

  const speedButtons = root.querySelectorAll<HTMLButtonElement>("[data-speed]");
  function selectSpeed(speed: number): void {
    loop.speed = speed;
    speedButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === speed)),
    );
  }
  speedButtons.forEach((b) =>
    b.addEventListener("click", () => selectSpeed(Number(b.dataset.speed))),
  );
  selectSpeed(1);

  // --- Cenas -------------------------------------------------------------
  root.querySelectorAll<HTMLButtonElement>("[data-scene]").forEach((b) =>
    b.addEventListener("click", () => {
      world =
        b.dataset.scene === "two-passages"
          ? buildTwoPassagesScene(engine, settings)
          : buildEmptyScene(engine, settings);
    }),
  );

  // --- Mouse no mapa -----------------------------------------------------
  function toWorld(e: PointerEvent): Vec2 {
    return screenToWorld(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      world.width,
      world.height,
    );
  }

  function paint(at: Vec2): void {
    const from = lastPaint ?? at;
    for (const p of pointsAlong(from, at, BRUSH_RADIUS / 2)) {
      engine.setObstacle(world, p, BRUSH_RADIUS, tool === "wall");
    }
    lastPaint = at;
  }

  canvas.addEventListener("pointerdown", (e) => {
    const at = toWorld(e);
    if (tool === "food") {
      engine.addFood(world, at, FOOD_PER_CLICK);
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    lastPaint = undefined;
    paint(at);
  });
  canvas.addEventListener("pointermove", (e) => {
    hover = toWorld(e);
    if (lastPaint && canvas.hasPointerCapture(e.pointerId)) paint(hover);
  });
  const stopPainting = () => {
    lastPaint = undefined;
  };
  canvas.addEventListener("pointerup", stopPainting);
  canvas.addEventListener("pointercancel", stopPainting);
  canvas.addEventListener("pointerleave", () => {
    hover = undefined;
  });

  // --- Indicadores -------------------------------------------------------
  const indicatorEls = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>("[data-indicator]").forEach((el) => {
    indicatorEls.set(el.dataset.indicator ?? "", el);
  });
  function updateIndicators(): void {
    const values = computeIndicators(world);
    for (const [key, value] of Object.entries(values)) {
      const el = indicatorEls.get(key);
      const text = value.toLocaleString("pt-BR");
      if (el && el.textContent !== text) el.textContent = text;
    }
  }

  loop.start();
}

function query<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Elemento ${selector} não encontrado.`);
  return el;
}
