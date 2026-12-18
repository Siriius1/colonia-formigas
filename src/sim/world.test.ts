import { describe, expect, it } from "vitest";

import { createWorld } from "./world";

describe("createWorld", () => {
  it("coloca o ninho no centro do mundo", () => {
    const world = createWorld(800, 600);
    expect(world.nest.position).toEqual({ x: 400, y: 300 });
  });

  it("dimensiona o ninho pelo menor lado do mundo", () => {
    expect(createWorld(800, 600).nest.radius).toBeCloseTo(24);
  });

  it("recusa um mundo sem área", () => {
    expect(() => createWorld(0, 600)).toThrow();
    expect(() => createWorld(800, -1)).toThrow();
  });
});
