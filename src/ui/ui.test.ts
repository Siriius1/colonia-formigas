import { describe, expect, it } from "vitest";

import type { World } from "../sim/types";
import { antFrame, GAIT_FRAMES } from "./antSprites";
import { fakeEngine } from "./dev/fakeEngine";
import { computeIndicators } from "./indicators";
import { pointsAlong, screenToWorld } from "./input";
import { MAX_STEPS_PER_FRAME, planSteps, STEP_MS } from "./loop";
import { fillTrailPixels } from "./renderer";
import { buildTwoPassagesScene, TWO_PASSAGES } from "./scenes";
import { visibleCrumbs } from "./scenery";

const settings = { width: 960, height: 600, antCount: 50, seed: 7 };

function isWall(world: World, x: number, y: number): boolean {
  const { cols, cellSize, cells } = world.obstacles;
  return (
    cells[Math.floor(y / cellSize) * cols + Math.floor(x / cellSize)] === 1
  );
}

describe("planSteps", () => {
  it("roda um passo por intervalo e guarda o que sobra", () => {
    const plan = planSteps(0, STEP_MS * 2.5, 1);
    expect(plan.steps).toBe(2);
    expect(plan.carryMs).toBeCloseTo(STEP_MS * 0.5);
  });

  it("multiplica os passos pela velocidade", () => {
    expect(planSteps(0, STEP_MS * 2, 4).steps).toBe(8);
  });

  it("não passa do limite por quadro e descarta o atraso", () => {
    const plan = planSteps(0, STEP_MS * 1000, 1);
    expect(plan.steps).toBe(MAX_STEPS_PER_FRAME);
    expect(plan.carryMs).toBe(0);
  });
});

describe("screenToWorld", () => {
  it("converte o mouse num canvas encolhido para unidades do mundo", () => {
    const rect = { left: 100, top: 50, width: 480, height: 300 };
    expect(screenToWorld(340, 200, rect, 960, 600)).toEqual({ x: 480, y: 300 });
  });
});

describe("pointsAlong", () => {
  it("preenche o caminho do mouse sem buracos maiores que o espaçamento", () => {
    const points = pointsAlong({ x: 0, y: 0 }, { x: 100, y: 0 }, 6);
    expect(points.at(-1)).toEqual({ x: 100, y: 0 });
    expect(points.length).toBe(17);
  });
});

describe("computeIndicators", () => {
  it("conta formigas carregando e comida restante", () => {
    const world = fakeEngine.createWorld(settings);
    world.ants[0]!.carryingFood = true;
    fakeEngine.addFood(world, { x: 100, y: 100 }, 30);
    fakeEngine.addFood(world, { x: 200, y: 100 }, 20);
    expect(computeIndicators(world)).toEqual({
      foodInNest: 0,
      ants: 50,
      carrying: 1,
      foodLeft: 50,
    });
  });
});

describe("buildTwoPassagesScene", () => {
  const world = buildTwoPassagesScene(fakeEngine, settings);
  const wallX = settings.width * TWO_PASSAGES.wallX;

  it("fecha a parede fora das passagens", () => {
    expect(isWall(world, wallX, 10)).toBe(true);
    expect(isWall(world, wallX, settings.height / 2)).toBe(true);
    expect(isWall(world, wallX, settings.height - 10)).toBe(true);
  });

  it("deixa as duas passagens abertas", () => {
    for (const p of TWO_PASSAGES.passages) {
      expect(isWall(world, wallX, p * settings.height)).toBe(false);
    }
  });

  it("põe o ninho de um lado e a comida do outro", () => {
    expect(world.nest.position.x).toBeLessThan(wallX);
    expect(world.food[0]!.position.x).toBeGreaterThan(wallX);
  });
});

describe("fakeEngine", () => {
  it("é reproduzível com a mesma semente", () => {
    const a = fakeEngine.createWorld(settings);
    const b = fakeEngine.createWorld(settings);
    for (let i = 0; i < 100; i++) {
      fakeEngine.step(a);
      fakeEngine.step(b);
    }
    expect(a.ants).toEqual(b.ants);
  });

  it("borracha apaga a parede", () => {
    const world = fakeEngine.createWorld(settings);
    fakeEngine.setObstacle(world, { x: 100, y: 100 }, 12, true);
    expect(isWall(world, 100, 100)).toBe(true);
    fakeEngine.setObstacle(world, { x: 100, y: 100 }, 12, false);
    expect(isWall(world, 100, 100)).toBe(false);
  });

  it("formigas pegam comida e levam ao ninho", () => {
    const world = fakeEngine.createWorld(settings);
    const { x, y } = world.nest.position;
    fakeEngine.addFood(world, { x: x + 40, y }, 50);
    for (let i = 0; i < 5000; i++) fakeEngine.step(world);
    expect(world.stats.foodInNest).toBeGreaterThan(0);
  });
});

describe("fillTrailPixels", () => {
  it("deixa transparente onde não há feromônio e colore onde há", () => {
    const grid = {
      cols: 2,
      rows: 1,
      cellSize: 8,
      toHome: new Float32Array([0, 0]),
      toFood: new Float32Array([0, 1]),
    };
    const out = new Uint8ClampedArray(8);
    fillTrailPixels(grid, out);
    expect(out[3]).toBe(0);
    expect(Array.from(out.slice(4, 8))).toEqual([214, 82, 32, 210]);
  });
});

describe("antFrame", () => {
  it("avança a pose com o tempo e volta ao começo do ciclo", () => {
    expect(antFrame(0, 0)).toBe(0);
    expect(antFrame(3, 0)).toBe(1);
    expect(antFrame(3 * GAIT_FRAMES, 0)).toBe(0);
  });

  it("formigas vizinhas não ficam na mesma pose", () => {
    expect(antFrame(0, 0)).not.toBe(antFrame(0, 1));
  });
});

describe("visibleCrumbs", () => {
  it("mostra migalhas proporcionais à comida que resta", () => {
    expect(visibleCrumbs(40, 100, 100)).toBe(40);
    expect(visibleCrumbs(40, 50, 100)).toBe(20);
  });

  it("mostra pelo menos uma migalha enquanto houver comida, e nenhuma depois", () => {
    expect(visibleCrumbs(40, 1, 1000)).toBe(1);
    expect(visibleCrumbs(40, 0, 100)).toBe(0);
  });
});
