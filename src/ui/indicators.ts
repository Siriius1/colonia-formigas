import type { World } from "../sim/types";

export type Indicators = {
  foodInNest: number;
  ants: number;
  carrying: number;
  foodLeft: number;
};

/** Números mostrados no painel, calculados a partir do mundo. */
export function computeIndicators(world: World): Indicators {
  let carrying = 0;
  for (const ant of world.ants) if (ant.carryingFood) carrying++;

  let foodLeft = 0;
  for (const source of world.food) foodLeft += Math.max(0, source.amount);

  return {
    foodInNest: world.stats.foodInNest,
    ants: world.ants.length,
    carrying,
    foodLeft,
  };
}
