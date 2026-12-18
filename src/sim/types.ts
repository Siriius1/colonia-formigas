/**
 * Contrato entre o motor (src/sim) e a interface (src/ui).
 *
 * RASCUNHO: Luiz e Leo combinam juntos o formato final das formigas, do
 * feromônio, da comida e dos obstáculos antes da primeira entrega. Por enquanto
 * só existe o necessário para a base abrir: o tamanho do mundo e o ninho.
 */

/** Uma posição no mundo, em unidades do mundo (não em pixels). */
export type Vec2 = { x: number; y: number };

export type Nest = {
  position: Vec2;
  radius: number;
};

export type World = {
  width: number;
  height: number;
  nest: Nest;
};
