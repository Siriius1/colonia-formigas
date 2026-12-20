/**
 * Loop de animação com passo fixo: a simulação avança sempre no mesmo ritmo
 * (60 passos por segundo em 1×), não importa a taxa de quadros da tela. Assim
 * o comportamento das formigas não muda entre um monitor de 60 Hz e um de 144 Hz.
 */

export const STEP_MS = 1000 / 60;
/** Limite de passos por quadro: evita travar a aba depois de muito tempo parada. */
export const MAX_STEPS_PER_FRAME = 16;

/**
 * Calcula quantos passos rodar neste quadro. O tempo que sobra (menos de um
 * passo) fica guardado para o próximo quadro.
 */
export function planSteps(
  carryMs: number,
  elapsedMs: number,
  speed: number,
): { steps: number; carryMs: number } {
  const available = carryMs + elapsedMs * speed;
  const steps = Math.min(MAX_STEPS_PER_FRAME, Math.floor(available / STEP_MS));
  // Se bateu no limite, descarta o atraso em vez de acumular para sempre.
  const rest = steps === MAX_STEPS_PER_FRAME ? 0 : available - steps * STEP_MS;
  return { steps, carryMs: rest };
}

export type Loop = {
  start(): void;
  paused: boolean;
  speed: number;
};

export function createLoop(onStep: () => void, onFrame: () => void): Loop {
  let carryMs = 0;
  let last: number | undefined;

  const loop: Loop = {
    paused: false,
    speed: 1,
    start() {
      requestAnimationFrame(frame);
    },
  };

  function frame(now: number): void {
    // Limita o intervalo: ao voltar de outra aba, não tenta recuperar tudo.
    const elapsed = last === undefined ? 0 : Math.min(now - last, 250);
    last = now;

    if (!loop.paused) {
      const plan = planSteps(carryMs, elapsed, loop.speed);
      carryMs = plan.carryMs;
      for (let i = 0; i < plan.steps; i++) onStep();
    }
    onFrame();
    requestAnimationFrame(frame);
  }

  return loop;
}
