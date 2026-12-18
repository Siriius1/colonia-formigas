/**
 * Desenho das formigas. Cada pose (passo da caminhada, com ou sem comida) é
 * desenhada uma vez só numa imagem pequena; a cada quadro a interface só
 * "carimba" a imagem girada na direção da formiga. Assim dá para ter patas,
 * antenas e animação sem pesar com centenas de formigas.
 *
 * Coordenadas do desenho: a formiga aponta para +x, com o tórax em (0, 0).
 */

export const ANT_COLORS = {
  body: "#2b2118",
  bodyHighlight: "#5a4636",
  carryingBody: "#8a3417",
  carryingHighlight: "#c0602f",
  food: "#5fb046",
  foodRing: "#2f6b22",
};

/** Poses do ciclo de passos. */
export const GAIT_FRAMES = 6;
/** Passos da simulação por pose: controla a velocidade das patas. */
const TICKS_PER_FRAME = 3;
/** Tamanho final da formiga no mundo (1 = cerca de 12 unidades de comprimento). */
export const ANT_SCALE = 0.95;

/** Área do desenho em unidades, centrada no tórax. */
const BOX = { left: -6.6, right: 6.6, top: -4.4, bottom: 4.4 };
/** Resolução extra do desenho: fica nítido mesmo girado e reduzido. */
const RESOLUTION = 4;

export type AntSprites = {
  walking: HTMLCanvasElement[];
  carrying: HTMLCanvasElement[];
  /** Posição do tórax dentro da imagem, em unidades. */
  originX: number;
  originY: number;
  width: number;
  height: number;
};

/**
 * Qual pose desenhar. Cada formiga começa num ponto diferente do ciclo (pelo
 * índice) para não marcharem todas juntas. Com a simulação pausada, as patas param.
 */
export function antFrame(tick: number, index: number): number {
  return (Math.floor(tick / TICKS_PER_FRAME) + index) % GAIT_FRAMES;
}

export function createAntSprites(): AntSprites {
  const width = BOX.right - BOX.left;
  const height = BOX.bottom - BOX.top;
  const make = (frame: number, carrying: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * RESOLUTION);
    canvas.height = Math.ceil(height * RESOLUTION);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(RESOLUTION, RESOLUTION);
      ctx.translate(-BOX.left, -BOX.top);
      drawAnt(ctx, frame, carrying);
    }
    return canvas;
  };

  const frames = Array.from({ length: GAIT_FRAMES }, (_, i) => i);
  return {
    walking: frames.map((f) => make(f, false)),
    carrying: frames.map((f) => make(f, true)),
    originX: -BOX.left,
    originY: -BOX.top,
    width,
    height,
  };
}

/**
 * Patas: três pares saindo do tórax. As formigas andam em "tripé": a pata da
 * frente e a de trás de um lado se movem junto com a do meio do outro lado.
 */
const LEGS = [
  { hipX: 0.7, footX: 2.9, footY: 3.1, tripod: 0 },
  { hipX: 0.0, footX: 0.1, footY: 3.6, tripod: 1 },
  { hipX: -0.7, footX: -2.8, footY: 3.3, tripod: 0 },
];

function drawAnt(
  ctx: CanvasRenderingContext2D,
  frame: number,
  carrying: boolean,
): void {
  const body = carrying ? ANT_COLORS.carryingBody : ANT_COLORS.body;
  const highlight = carrying
    ? ANT_COLORS.carryingHighlight
    : ANT_COLORS.bodyHighlight;
  const phase = (frame / GAIT_FRAMES) * Math.PI * 2;
  const swing = Math.sin(phase) * 0.9;

  ctx.strokeStyle = body;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Patas (desenhadas antes do corpo, para ficarem por baixo).
  ctx.lineWidth = 0.6;
  for (const side of [-1, 1]) {
    for (const leg of LEGS) {
      // Lado esquerdo e direito usam tripés opostos.
      const inTripodA = (leg.tripod === 0) === (side === -1);
      const offset = inTripodA ? swing : -swing;
      const footX = leg.footX + offset;
      const footY = leg.footY * side;
      const kneeX = leg.hipX + (footX - leg.hipX) * 0.45;
      const kneeY = 2.2 * side;
      ctx.beginPath();
      ctx.moveTo(leg.hipX, 0.4 * side);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
    }
  }

  // Antenas, dobradas como cotovelos e balançando de leve com o passo.
  ctx.lineWidth = 0.45;
  for (const side of [-1, 1]) {
    const wiggle = Math.sin(phase + side) * 0.25;
    ctx.beginPath();
    ctx.moveTo(3.0, 0.45 * side);
    ctx.lineTo(4.0, (1.7 + wiggle) * side);
    ctx.lineTo(5.6, (1.5 + wiggle) * side);
    ctx.stroke();
  }

  // Corpo: abdômen, cintura fina, tórax e cabeça.
  ctx.fillStyle = body;
  fillEllipse(ctx, -3.6, 0, 2.6, 1.85);
  fillEllipse(ctx, -1.35, 0, 0.6, 0.45);
  fillEllipse(ctx, 0, 0, 1.55, 0.95);
  fillEllipse(ctx, 2.35, 0, 1.25, 1.15);

  // Brilho no abdômen e na cabeça dá volume.
  ctx.fillStyle = highlight;
  fillEllipse(ctx, -3.9, -0.6, 1.2, 0.55);
  fillEllipse(ctx, 2.3, -0.4, 0.5, 0.35);

  if (carrying) {
    // A porção de comida vai presa nas mandíbulas.
    ctx.beginPath();
    ctx.arc(4.7, 0, 1.35, 0, Math.PI * 2);
    ctx.fillStyle = ANT_COLORS.food;
    ctx.fill();
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = ANT_COLORS.foodRing;
    ctx.stroke();
  }
}

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
