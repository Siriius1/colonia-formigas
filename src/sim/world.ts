import type { World } from "./types";

/** Cria um mundo vazio com o ninho no centro. */
export function createWorld(width: number, height: number): World {
  if (width <= 0 || height <= 0) {
    throw new Error("O mundo precisa ter largura e altura positivas.");
  }

  return {
    width,
    height,
    nest: {
      position: { x: width / 2, y: height / 2 },
      radius: Math.min(width, height) * 0.04,
    },
  };
}
