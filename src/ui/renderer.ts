import type { PheromoneGrid, Vec2, World } from "../sim/types";
import {
  ANT_SCALE,
  antFrame,
  createAntSprites,
  type AntSprites,
} from "./antSprites";
import {
  createFoodPainter,
  createNestImage,
  createWallPainter,
} from "./scenery";

export const COLORS = {
  ground: "#efe6d2",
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
 * O canvas tem `pixelRatio` pixels por unidade do mundo (1 em telas comuns).
 */
export function createRenderer(ctx: CanvasRenderingContext2D, pixelRatio = 1) {
  // O feromônio é desenhado num canvas pequeno (1 pixel por célula) e depois
  // ampliado com suavização: muito mais barato do que um retângulo por célula.
  const trailCanvas = document.createElement("canvas");
  const trailCtx = trailCanvas.getContext("2d");
  let trailImage: ImageData | undefined;
  const antSprites = createAntSprites();
  const drawFood = createFoodPainter();
  // Paredes e formigueiro dependem do tamanho do mundo/ninho: criados quando
  // aparecem e refeitos se o tamanho mudar.
  let walls:
    { key: string; draw: ReturnType<typeof createWallPainter> } | undefined;
  let nest:
    { radius: number; image: ReturnType<typeof createNestImage> } | undefined;

  function drawWalls(world: World): void {
    const key = `${world.width}x${world.height}`;
    if (walls?.key !== key) {
      walls = {
        key,
        draw: createWallPainter(world.width, world.height, pixelRatio),
      };
    }
    walls.draw(ctx, world.obstacles);
  }

  function drawNest(world: World): void {
    const { position, radius } = world.nest;
    if (nest?.radius !== radius) {
      nest = { radius, image: createNestImage(radius, pixelRatio * 2) };
    }
    const { canvas, size } = nest.image;
    ctx.drawImage(
      canvas,
      position.x - size / 2,
      position.y - size / 2,
      size,
      size,
    );
  }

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
    // A partir daqui tudo é desenhado em unidades do mundo.
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, world.width, world.height);

    if (options.showPheromone) drawPheromone(world);
    drawNest(world);
    drawWalls(world);
    drawFood(ctx, world.food);
    drawAnts(ctx, world, antSprites, pixelRatio);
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

function drawAnts(
  ctx: CanvasRenderingContext2D,
  world: World,
  sprites: AntSprites,
  pixelRatio: number,
): void {
  const s = ANT_SCALE * pixelRatio;
  const p = pixelRatio;
  const tick = world.stats.tick;
  ctx.imageSmoothingEnabled = true;
  world.ants.forEach((ant, i) => {
    const frames = ant.carryingFood ? sprites.carrying : sprites.walking;
    const image = frames[antFrame(tick, i)];
    if (!image) return;
    // Gira e escala em volta da posição da formiga numa operação só.
    const cos = Math.cos(ant.heading) * s;
    const sin = Math.sin(ant.heading) * s;
    ctx.setTransform(
      cos,
      sin,
      -sin,
      cos,
      ant.position.x * p,
      ant.position.y * p,
    );
    ctx.drawImage(
      image,
      -sprites.originX,
      -sprites.originY,
      sprites.width,
      sprites.height,
    );
  });
  ctx.setTransform(p, 0, 0, p, 0, 0);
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
