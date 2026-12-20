import type { FoodSource, ObstacleGrid } from "../sim/types";

/**
 * Desenho do cenário: formigueiro, comida e paredes. Tudo que não muda a cada
 * quadro é desenhado uma vez numa imagem guardada e só "carimbado" depois.
 */

export const SCENERY_COLORS = {
  /** Migalhas de comida, do tom mais escuro ao mais claro. */
  crumbs: ["#d9952b", "#e9ac3f", "#f3c35c"],
  crumbOutline: "#8a5512",
  crumbHighlight: "#fde3a1",
  foodShadow: "rgba(90, 60, 25, 0.22)",
  wallShadow: "rgba(60, 40, 20, 0.25)",
  wallEdge: "#57524b",
  wallBody: "#77716a",
  wallSpeckDark: "#625d56",
  wallSpeckLight: "#a29d95",
};

/** Gerador com semente: o mesmo formigueiro/monte sai sempre igual. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function offscreen(width: number, height: number, resolution: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * resolution));
  canvas.height = Math.max(1, Math.ceil(height * resolution));
  const ctx = canvas.getContext("2d");
  return { canvas, ctx };
}

// --- Formigueiro ------------------------------------------------------------

/** Até onde a terra solta se espalha, em múltiplos do raio do ninho. */
const NEST_SPREAD = 1.5;

/** Monte de terra visto de cima, com a entrada no meio e grãos soltos em volta. */
export function createNestImage(radius: number, resolution: number) {
  const extent = radius * NEST_SPREAD;
  const size = extent * 2;
  const { canvas, ctx } = offscreen(size, size, resolution);
  if (!ctx) return { canvas, size };
  ctx.scale(resolution, resolution);
  ctx.translate(extent, extent);
  const rand = seeded(Math.round(radius * 1000));

  // Monte: escuro perto da entrada, clareando até a terra solta da borda.
  const mound = ctx.createRadialGradient(0, 0, 0, 0, 0, extent);
  mound.addColorStop(0, "#3b2413");
  mound.addColorStop(0.2, "#5a3a1f");
  mound.addColorStop(0.42, "#86603a");
  mound.addColorStop(0.58, "#a27a4d");
  mound.addColorStop(0.68, "#b89262");
  mound.addColorStop(0.82, "rgba(184, 146, 98, 0.45)");
  mound.addColorStop(1, "rgba(184, 146, 98, 0)");
  ctx.fillStyle = mound;
  ctx.beginPath();
  ctx.arc(0, 0, extent, 0, Math.PI * 2);
  ctx.fill();

  // Grãos de terra: mais densos no monte, espalhados na borda.
  const grainColors = ["#6e4a2a", "#9a7046", "#c7a172", "#5a3a20", "#d8b98c"];
  for (let i = 0; i < 220; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = radius * (0.35 + Math.pow(rand(), 0.8) * (NEST_SPREAD - 0.4));
    const r = 0.35 + rand() * 0.9;
    ctx.globalAlpha = dist > radius ? 0.55 : 0.85;
    ctx.fillStyle = grainColors[i % grainColors.length] ?? "#9a7046";
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Entrada: um buraco escuro que se esfuma no monte.
  const holeR = radius * 0.3;
  const hole = ctx.createRadialGradient(0, 0, holeR * 0.3, 0, 0, holeR * 1.5);
  hole.addColorStop(0, "#120a05");
  hole.addColorStop(0.55, "#1f130a");
  hole.addColorStop(1, "rgba(31, 19, 10, 0)");
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(0, 0, holeR * 1.5, 0, Math.PI * 2);
  ctx.fill();

  return { canvas, size };
}

// --- Comida -----------------------------------------------------------------

type Crumb = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
  shade: number;
};

type Pile = { initialAmount: number; crumbs: Crumb[] };

/**
 * Quantas migalhas mostrar: proporcional à comida que ainda resta, e pelo menos
 * uma enquanto houver comida.
 */
export function visibleCrumbs(
  total: number,
  amount: number,
  initialAmount: number,
): number {
  if (amount <= 0 || initialAmount <= 0) return 0;
  return Math.max(
    1,
    Math.min(total, Math.ceil((total * amount) / initialAmount)),
  );
}

function createPile(source: FoodSource): Pile {
  const rand = seeded(source.id * 7919 + 17);
  const R = source.radius;
  const count = Math.round(Math.min(110, Math.max(14, (Math.PI * R * R) / 16)));
  const crumbs: Crumb[] = [];
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    // Mais migalhas no centro, como um montinho.
    const dist = R * 0.92 * Math.pow(rand(), 0.75);
    const size = 1.5 + rand() * 1.3;
    crumbs.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rx: size,
      ry: size * (0.65 + rand() * 0.3),
      rotation: rand() * Math.PI,
      shade: Math.floor(rand() * SCENERY_COLORS.crumbs.length),
    });
  }
  // Do centro para fora: quando a comida diminui, o monte encolhe pela borda.
  crumbs.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  return { initialAmount: source.amount, crumbs };
}

/** Desenha cada fonte como um monte de migalhas que encolhe conforme é levada. */
export function createFoodPainter() {
  const piles = new Map<number, Pile>();

  return function drawFood(
    ctx: CanvasRenderingContext2D,
    food: FoodSource[],
  ): void {
    const alive = new Set<number>();
    for (const source of food) {
      if (source.amount <= 0) continue;
      alive.add(source.id);
      let pile = piles.get(source.id);
      if (!pile) {
        pile = createPile(source);
        piles.set(source.id, pile);
      }
      pile.initialAmount = Math.max(pile.initialAmount, source.amount);

      const shown = pile.crumbs.slice(
        0,
        visibleCrumbs(pile.crumbs.length, source.amount, pile.initialAmount),
      );
      const last = shown.at(-1);
      const reach = (last ? Math.hypot(last.x, last.y) : 0) + 4;
      const { x, y } = source.position;

      const shadow = ctx.createRadialGradient(
        x + 1,
        y + 1.8,
        0,
        x + 1,
        y + 1.8,
        reach,
      );
      shadow.addColorStop(0, SCENERY_COLORS.foodShadow);
      shadow.addColorStop(1, "rgba(90, 60, 25, 0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(x + 1, y + 1.8, reach, 0, Math.PI * 2);
      ctx.fill();

      // De cima para baixo, para as de baixo ficarem "na frente".
      shown.sort((a, b) => a.y - b.y);
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = SCENERY_COLORS.crumbOutline;
      for (const c of shown) {
        ctx.beginPath();
        ctx.ellipse(x + c.x, y + c.y, c.rx, c.ry, c.rotation, 0, Math.PI * 2);
        ctx.fillStyle = SCENERY_COLORS.crumbs[c.shade] ?? "#e9ac3f";
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = SCENERY_COLORS.crumbHighlight;
      for (const c of shown) {
        ctx.beginPath();
        ctx.arc(
          x + c.x - c.rx * 0.3,
          y + c.y - c.ry * 0.35,
          c.rx * 0.3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    for (const id of piles.keys()) if (!alive.has(id)) piles.delete(id);
  };
}

// --- Paredes ----------------------------------------------------------------

/**
 * Paredes como rocha: cada célula vira um círculo um pouco maior que ela, e os
 * círculos vizinhos se fundem em bordas arredondadas. Sombra, borda escura e
 * corpo deslocado para cima dão relevo. A imagem só é refeita quando a parede muda.
 */
export function createWallPainter(
  width: number,
  height: number,
  resolution: number,
) {
  const { canvas, ctx: layer } = offscreen(width, height, resolution);
  let snapshot: Uint8Array | undefined;

  function changed(cells: Uint8Array): boolean {
    if (!snapshot || snapshot.length !== cells.length) return true;
    for (let i = 0; i < cells.length; i++) {
      if (snapshot[i] !== cells[i]) return true;
    }
    return false;
  }

  function redraw(grid: ObstacleGrid): void {
    if (!layer) return;
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.clearRect(0, 0, canvas.width, canvas.height);
    layer.setTransform(resolution, 0, 0, resolution, 0, 0);

    const s = grid.cellSize;
    const centers: { x: number; y: number; i: number }[] = [];
    for (let row = 0; row < grid.rows; row++) {
      for (let col = 0; col < grid.cols; col++) {
        const i = row * grid.cols + col;
        if (grid.cells[i] === 1) {
          centers.push({ x: (col + 0.5) * s, y: (row + 0.5) * s, i });
        }
      }
    }

    const pass = (color: string, r: number, dx: number, dy: number) => {
      layer.fillStyle = color;
      layer.beginPath();
      for (const c of centers) {
        layer.moveTo(c.x + dx + r, c.y + dy);
        layer.arc(c.x + dx, c.y + dy, r, 0, Math.PI * 2);
      }
      layer.fill();
    };
    // Círculos maiores que a célula: vizinhos se fundem e a borda fica lisa,
    // inclusive em paredes pintadas na diagonal.
    pass(SCENERY_COLORS.wallShadow, s * 0.92, 1.6, 2.4);
    pass(SCENERY_COLORS.wallEdge, s * 0.88, 0, 0);
    pass(SCENERY_COLORS.wallBody, s * 0.7, -0.5, -0.7);

    // Pintinhas de textura, sempre no mesmo lugar para cada célula.
    for (const c of centers) {
      const rand = seeded(c.i * 2654435761);
      for (let k = 0; k < 2; k++) {
        layer.fillStyle =
          rand() < 0.5
            ? SCENERY_COLORS.wallSpeckDark
            : SCENERY_COLORS.wallSpeckLight;
        layer.beginPath();
        layer.arc(
          c.x + (rand() - 0.5) * s * 0.9,
          c.y + (rand() - 0.5) * s * 0.9,
          0.45 + rand() * 0.4,
          0,
          Math.PI * 2,
        );
        layer.fill();
      }
    }
    snapshot = grid.cells.slice();
  }

  return function drawWalls(
    ctx: CanvasRenderingContext2D,
    grid: ObstacleGrid,
  ): void {
    if (changed(grid.cells)) redraw(grid);
    ctx.drawImage(canvas, 0, 0, width, height);
  };
}
