/**
 * Contrato entre o motor (src/sim) e a interface (src/ui).
 *
 * PROPOSTA DO LEO, ainda não aprovada pelo Luiz (veja docs/HANDOFF.md). A
 * interface já lê este formato usando um motor de mentira (src/ui/dev). Ao
 * revisar, o Luiz pode mudar o que quiser: a interface se ajusta.
 *
 * Unidades: posições e tamanhos em unidades do mundo (hoje 1 unidade = 1 pixel
 * do canvas). Ângulos em radianos, 0 apontando para +x e crescendo no sentido
 * horário na tela (y cresce para baixo).
 */

/** Uma posição no mundo, em unidades do mundo (não em pixels). */
export type Vec2 = { x: number; y: number };

export type Nest = {
  position: Vec2;
  radius: number;
};

export type Ant = {
  position: Vec2;
  /** Direção para onde a formiga está andando, em radianos. */
  heading: number;
  /** true enquanto leva uma porção de comida de volta ao ninho. */
  carryingFood: boolean;
};

export type FoodSource = {
  id: number;
  position: Vec2;
  radius: number;
  /** Porções restantes. O motor remove a fonte quando chega a 0. */
  amount: number;
};

/**
 * Grade que cobre o mundo. A célula (col, row) fica em `row * cols + col` nos
 * arrays e cobre de (col * cellSize, row * cellSize) até a próxima célula.
 */
export type Grid = {
  cols: number;
  rows: number;
  cellSize: number;
};

/** Obstáculos: 1 = parede, 0 = livre. */
export type ObstacleGrid = Grid & {
  cells: Uint8Array;
};

/**
 * Feromônio em dois canais, na mesma grade dos obstáculos. Valores entre 0 e 1
 * (a interface desenha 1 como intensidade máxima).
 */
export type PheromoneGrid = Grid & {
  /** Deixado por quem está explorando: aponta o caminho de volta ao ninho. */
  toHome: Float32Array;
  /** Deixado por quem volta com comida: aponta o caminho até a comida. */
  toFood: Float32Array;
};

export type ColonyStats = {
  /** Porções de comida que já chegaram ao ninho. */
  foodInNest: number;
  /** Quantos passos a simulação já avançou. */
  tick: number;
};

export type World = {
  width: number;
  height: number;
  nest: Nest;
  ants: Ant[];
  food: FoodSource[];
  obstacles: ObstacleGrid;
  pheromone: PheromoneGrid;
  stats: ColonyStats;
};

export type WorldOptions = {
  width: number;
  height: number;
  antCount: number;
  /** Semente da aleatoriedade: a mesma semente gera a mesma simulação. */
  seed: number;
  /** Onde fica o ninho. Sem valor, o motor escolhe (o centro do mundo). */
  nestPosition?: Vec2;
};

/**
 * O que a interface pede ao motor. Todas as funções alteram o `world` recebido;
 * a interface só lê o mundo e redesenha.
 */
export type Engine = {
  createWorld(options: WorldOptions): World;
  /** Avança um passo fixo de tempo. A interface chama várias vezes por quadro. */
  step(world: World): void;
  addFood(world: World, position: Vec2, amount: number): void;
  /** Marca (`blocked = true`) ou limpa as células dentro do círculo. */
  setObstacle(
    world: World,
    position: Vec2,
    radius: number,
    blocked: boolean,
  ): void;
};
