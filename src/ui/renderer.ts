import type { PheromoneGrid, Vec2, World } from "../sim/types";

export const COLORS = {
  ground: "#efe6d2",
  nest: "#7a4a24",
  nestRing: "#5a3418",
  wall: "#5b5f66",
  food: "#4d9a3a",
  foodRing: "#2f6b22",
  ant: "#2b2118",
  antCarrying: "#b4441b",
  /** Feromônio deixado por quem volta com comida. */
  trailToFood: [214, 82, 32] as const,
  /** Feromônio deixado por quem explora. */
  trailToHome: [58, 104, 214] as const,
};

const HOME_TRAIL_WEIGHT = 0.3;

export type DrawOptions = {
  showPheromone: boolean;
  /** Círculo do pincel embaixo do mouse, quando há uma ferramenta de pintar. */
  brush?: { position: Vec2; radius: number; erasing: boolean };
};

/**
 * Desenha o estado do mundo no canvas. Só lê o mundo: quem muda o estado é o motor.
 * O canvas tem o mesmo tamanho do mundo, então 1 unidade do mundo = 1 pixel.
 */
export function createRenderer(ctx: CanvasRenderingContext2D) {
  // O feromônio é desenhado num canvas pequeno (1 pixel por célula) e depois
  // ampliado com suavização: muito mais barato do que um retângulo por célula.
  const trailCanvas = document.createElement("canvas");
  const trailCtx = trailCanvas.getContext("2d");
  let trailImage: ImageData | undefined;

  function drawPheromone(world: World): void {
    const grid = world.pheromone;
    if (!trailCtx) return;
    if (
      !trailImage ||
      trailImage.width !== grid.cols ||
      trailImage.height !== grid.rows
    ) {
      trailCanvas.width = grid.cols;
      trailCanvas.height = grid.rows;
      trailImage = trailCtx.createImageData(grid.cols, grid.rows);
    }
    fillTrailPixels(grid, trailImage.data);
    trailCtx.putImageData(trailImage, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      trailCanvas,
      0,
      0,
      grid.cols * grid.cellSize,
      grid.rows * grid.cellSize,
    );
  }

  return function draw(world: World, options: DrawOptions): void {
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, world.width, world.height);

    if (options.showPheromone) drawPheromone(world);
    drawObstacles(ctx, world);
    drawFood(ctx, world);
    drawNest(ctx, world);
    drawAnts(ctx, world);
    if (options.brush) drawBrush(ctx, options.brush);
  };
}

/**
 * Preenche os pixels RGBA do feromônio. A cor mistura os dois canais pelo peso
 * de cada um; a opacidade segue o canal mais forte.
 */
export function fillTrailPixels(
  grid: PheromoneGrid,
  out: Uint8ClampedArray,
): void {
  const [fr, fg, fb] = COLORS.trailToFood;
  const [hr, hg, hb] = COLORS.trailToHome;
  for (let i = 0; i < grid.cols * grid.rows; i++) {
    const food = Math.min(1, grid.toFood[i] ?? 0);
    const home = Math.min(1, grid.toHome[i] ?? 0);
    const total = food + home;
    const p = i * 4;
    if (total <= 0.001) {
      out[p + 3] = 0;
      continue;
    }
    out[p] = (fr * food + hr * home) / total;
    out[p + 1] = (fg * food + hg * home) / total;
    out[p + 2] = (fb * food + hb * home) / total;
    // Raiz para trilhas fracas ainda aparecerem. O rastro até o ninho é deixado
    // por todas as exploradoras e cobriria o mapa; fica mais fraco para a
    // trilha até a comida (a que importa na demonstração) se destacar.
    out[p + 3] = Math.sqrt(Math.max(food, home * HOME_TRAIL_WEIGHT)) * 210;
  }
}

function drawObstacles(ctx: CanvasRenderingContext2D, world: World): void {
  const { cols, rows, cellSize, cells } = world.obstacles;
  ctx.fillStyle = COLORS.wall;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (cells[row * cols + col] === 1) {
        // +0.5 evita frestas entre células vizinhas.
        ctx.fillRect(
          col * cellSize,
          row * cellSize,
          cellSize + 0.5,
          cellSize + 0.5,
        );
      }
    }
  }
}

function drawFood(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.lineWidth = 2;
  for (const source of world.food) {
    if (source.amount <= 0) continue;
    ctx.beginPath();
    ctx.arc(
      source.position.x,
      source.position.y,
      source.radius,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = COLORS.food;
    ctx.fill();
    ctx.strokeStyle = COLORS.foodRing;
    ctx.stroke();
  }
}

function drawNest(ctx: CanvasRenderingContext2D, world: World): void {
  const { position, radius } = world.nest;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.nest;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.nestRing;
  ctx.stroke();
}

function drawAnts(ctx: CanvasRenderingContext2D, world: World): void {
  for (const ant of world.ants) {
    const { x, y } = ant.position;
    const cos = Math.cos(ant.heading);
    const sin = Math.sin(ant.heading);

    // Corpo alongado na direção do movimento.
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2, 1.6, ant.heading, 0, Math.PI * 2);
    ctx.fillStyle = ant.carryingFood ? COLORS.antCarrying : COLORS.ant;
    ctx.fill();

    if (ant.carryingFood) {
      // Porção de comida levada à frente da cabeça.
      ctx.beginPath();
      ctx.arc(x + cos * 3.6, y + sin * 3.6, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.food;
      ctx.fill();
    }
  }
}

function drawBrush(
  ctx: CanvasRenderingContext2D,
  brush: NonNullable<DrawOptions["brush"]>,
): void {
  ctx.beginPath();
  ctx.arc(brush.position.x, brush.position.y, brush.radius, 0, Math.PI * 2);
  ctx.setLineDash(brush.erasing ? [4, 3] : []);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = brush.erasing ? "#b42318" : "#2b2118";
  ctx.stroke();
  ctx.setLineDash([]);
}
