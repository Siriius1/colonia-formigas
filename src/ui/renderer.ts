import type { World } from "../sim/types";

const COLORS = {
  ground: "#efe6d2",
  nest: "#7a4a24",
  nestRing: "#5a3418",
};

/**
 * Desenha o estado do mundo no canvas. Só lê o mundo: quem muda o estado é o motor.
 * O canvas tem o mesmo tamanho do mundo, então 1 unidade do mundo = 1 pixel.
 */
export function drawWorld(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, world.width, world.height);

  const { position, radius } = world.nest;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.nest;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.nestRing;
  ctx.stroke();
}
