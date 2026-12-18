import type { World } from "./types";

// PROVISÓRIO (Leo): campos novos do contrato preenchidos vazios só para o
// projeto compilar. O Luiz substitui por createWorld(options: WorldOptions).
const CELL_SIZE = 8;

/** Cria um mundo vazio com o ninho no centro. */
export function createWorld(width: number, height: number): World {
  if (width <= 0 || height <= 0) {
    throw new Error("O mundo precisa ter largura e altura positivas.");
  }

  const cols = Math.ceil(width / CELL_SIZE);
  const rows = Math.ceil(height / CELL_SIZE);

  return {
    width,
    height,
    nest: {
      position: { x: width / 2, y: height / 2 },
      radius: Math.min(width, height) * 0.04,
    },
    ants: [],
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
}
