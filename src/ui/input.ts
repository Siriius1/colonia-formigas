import type { Vec2 } from "../sim/types";

/** Retângulo do canvas na tela, como o getBoundingClientRect devolve. */
export type ScreenRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Converte a posição do mouse (pixels da tela) para unidades do mundo. O canvas
 * pode aparecer encolhido pelo CSS, então não dá para usar o pixel direto.
 */
export function screenToWorld(
  clientX: number,
  clientY: number,
  rect: ScreenRect,
  worldWidth: number,
  worldHeight: number,
): Vec2 {
  return {
    x: ((clientX - rect.left) / rect.width) * worldWidth,
    y: ((clientY - rect.top) / rect.height) * worldHeight,
  };
}

/**
 * Pontos entre `from` e `to` com no máximo `spacing` de distância: o mouse
 * rápido pula vários pixels entre eventos, e sem isso a parede sairia furada.
 */
export function pointsAlong(from: Vec2, to: Vec2, spacing: number): Vec2[] {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(1, Math.ceil(dist / spacing));
  const points: Vec2[] = [];
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    points.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    });
  }
  return points;
}
