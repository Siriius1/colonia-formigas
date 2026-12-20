import type { Engine, Vec2, World, WorldOptions } from "../../sim/types";

/**
 * Motor DE MENTIRA, só para a interface ter dados enquanto o motor de verdade
 * (src/sim, do Luiz) não fica pronto. Segue o contrato de src/sim/types.ts.
 *
 * Não é a regra das formigas: quem explora anda ao acaso, quem leva comida vai
 * reto para o ninho e ninguém segue feromônio. Basta para testar desenho,
 * controles e indicadores. Sai de cena na integração (src/main.ts).
 */

const CELL_SIZE = 8;
const ANT_SPEED = 1.2;
const WANDER = 0.5;
const DEPOSIT_TO_HOME = 0.02;
const DEPOSIT_TO_FOOD = 0.06;
const EVAPORATION = 0.996;

/** Gerador pseudoaleatório com semente (mulberry32): mesma semente, mesma sequência. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rngs = new WeakMap<World, () => number>();
let nextFoodId = 1;

function rngOf(world: World): () => number {
  const rng = rngs.get(world);
  if (!rng) throw new Error("Mundo não foi criado por este motor.");
  return rng;
}

function cellIndex(world: World, p: Vec2): number {
  const { cols, rows, cellSize } = world.obstacles;
  const col = Math.floor(p.x / cellSize);
  const row = Math.floor(p.y / cellSize);
  if (col < 0 || row < 0 || col >= cols || row >= rows) return -1;
  return row * cols + col;
}

function isBlocked(world: World, p: Vec2): boolean {
  const i = cellIndex(world, p);
  return i < 0 || world.obstacles.cells[i] === 1;
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function createWorld(options: WorldOptions): World {
  const { width, height, antCount, seed } = options;
  const rng = createRng(seed);
  const cols = Math.ceil(width / CELL_SIZE);
  const rows = Math.ceil(height / CELL_SIZE);
  const nestPosition = options.nestPosition ?? { x: width / 2, y: height / 2 };

  const world: World = {
    width,
    height,
    nest: {
      position: { ...nestPosition },
      radius: Math.min(width, height) * 0.04,
    },
    ants: Array.from({ length: antCount }, () => ({
      position: { ...nestPosition },
      heading: rng() * Math.PI * 2,
      carryingFood: false,
    })),
    food: [],
    obstacles: {
      cols,
      rows,
      cellSize: CELL_SIZE,
      cells: new Uint8Array(cols * rows),
    },
    pheromone: {
      cols,
      rows,
      cellSize: CELL_SIZE,
      toHome: new Float32Array(cols * rows),
      toFood: new Float32Array(cols * rows),
    },
    stats: { foodInNest: 0, tick: 0 },
  };
  rngs.set(world, rng);
  return world;
}

function step(world: World): void {
  const rng = rngOf(world);
  const { nest, pheromone } = world;

  for (const ant of world.ants) {
    if (ant.carryingFood) {
      const toNest = Math.atan2(
        nest.position.y - ant.position.y,
        nest.position.x - ant.position.x,
      );
      ant.heading = toNest + (rng() - 0.5) * WANDER;
    } else {
      ant.heading += (rng() - 0.5) * WANDER;
    }

    const next = {
      x: ant.position.x + Math.cos(ant.heading) * ANT_SPEED,
      y: ant.position.y + Math.sin(ant.heading) * ANT_SPEED,
    };
    // Quem ficou presa dentro de uma parede recém-pintada pode sair andando.
    if (isBlocked(world, next) && !isBlocked(world, ant.position)) {
      ant.heading += Math.PI / 2 + rng() * Math.PI;
    } else {
      ant.position = next;
    }

    if (ant.carryingFood) {
      if (distance(ant.position, nest.position) <= nest.radius) {
        ant.carryingFood = false;
        world.stats.foodInNest += 1;
        ant.heading += Math.PI;
      }
    } else {
      const source = world.food.find(
        (f) => f.amount > 0 && distance(ant.position, f.position) <= f.radius,
      );
      if (source) {
        source.amount -= 1;
        ant.carryingFood = true;
      }
    }

    const i = cellIndex(world, ant.position);
    if (i >= 0) {
      const channel = ant.carryingFood ? pheromone.toFood : pheromone.toHome;
      const amount = ant.carryingFood ? DEPOSIT_TO_FOOD : DEPOSIT_TO_HOME;
      channel[i] = Math.min(1, (channel[i] ?? 0) + amount);
    }
  }

  for (let i = 0; i < pheromone.toHome.length; i++) {
    pheromone.toHome[i] = (pheromone.toHome[i] ?? 0) * EVAPORATION;
    pheromone.toFood[i] = (pheromone.toFood[i] ?? 0) * EVAPORATION;
  }

  world.food = world.food.filter((f) => f.amount > 0);
  world.stats.tick += 1;
}

function addFood(world: World, position: Vec2, amount: number): void {
  if (amount <= 0 || isBlocked(world, position)) return;
  world.food.push({
    id: nextFoodId++,
    position: { ...position },
    radius: 6 + Math.sqrt(amount),
    amount,
  });
}

function setObstacle(
  world: World,
  position: Vec2,
  radius: number,
  blocked: boolean,
): void {
  const { cols, rows, cellSize, cells } = world.obstacles;
  const minCol = Math.max(0, Math.floor((position.x - radius) / cellSize));
  const maxCol = Math.min(
    cols - 1,
    Math.floor((position.x + radius) / cellSize),
  );
  const minRow = Math.max(0, Math.floor((position.y - radius) / cellSize));
  const maxRow = Math.min(
    rows - 1,
    Math.floor((position.y + radius) / cellSize),
  );

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const center = { x: (col + 0.5) * cellSize, y: (row + 0.5) * cellSize };
      if (distance(center, position) > radius) continue;
      // O ninho nunca vira parede.
      if (
        blocked &&
        distance(center, world.nest.position) <= world.nest.radius
      ) {
        continue;
      }
      const i = row * cols + col;
      cells[i] = blocked ? 1 : 0;
      if (blocked) {
        world.pheromone.toHome[i] = 0;
        world.pheromone.toFood[i] = 0;
      }
    }
  }
}

export const fakeEngine: Engine = { createWorld, step, addFood, setObstacle };
