import type { Engine, World } from "../sim/types";

export type SceneSettings = {
  width: number;
  height: number;
  antCount: number;
  seed: number;
};

/** Mundo vazio, com o ninho onde o motor quiser. */
export function buildEmptyScene(engine: Engine, s: SceneSettings): World {
  return engine.createWorld({ ...s });
}

/**
 * Primeira demonstração: ninho à esquerda, comida à direita e, no meio, uma
 * parede de cima a baixo com duas passagens iguais. Monta tudo só com as
 * funções do contrato, então funciona com qualquer motor.
 */
export const TWO_PASSAGES = {
  wallX: 0.5,
  halfThickness: 10,
  /** Centro de cada passagem, em fração da altura. */
  passages: [0.25, 0.75],
  passageHeight: 70,
  foodAmount: 400,
};

export function buildTwoPassagesScene(engine: Engine, s: SceneSettings): World {
  const world = engine.createWorld({
    ...s,
    nestPosition: { x: s.width * 0.15, y: s.height / 2 },
  });

  const x = s.width * TWO_PASSAGES.wallX;
  const gaps = TWO_PASSAGES.passages.map((p) => p * s.height);
  const half = TWO_PASSAGES.halfThickness;
  const inGap = (y: number) =>
    gaps.some((g) => Math.abs(y - g) < TWO_PASSAGES.passageHeight / 2 + half);

  for (let y = 0; y <= s.height; y += half / 2) {
    if (!inGap(y)) engine.setObstacle(world, { x, y }, half, true);
  }

  engine.addFood(
    world,
    { x: s.width * 0.85, y: s.height / 2 },
    TWO_PASSAGES.foodAmount,
  );
  return world;
}
