import { MAX_SCALE, boundsOf, clampTranslation, focusOn, largestShape } from "@/lib/mapas/viewport";

const shapes = [
  { position: { x: 0, y: 240 }, size: { width: 105, height: 115 } },
  { position: { x: 0, y: 220 }, size: { width: 150, height: 20 } },
];

describe("formas", () => {
  it("calcula o retângulo que contém todas as formas", () => {
    expect(boundsOf(shapes)).toEqual({ x: 0, y: 220, width: 150, height: 135 });
  });

  it("escolhe a maior forma para o rótulo", () => {
    expect(largestShape(shapes)).toBe(shapes[0]);
    expect(largestShape([])).toBeUndefined();
  });
});

describe("clampTranslation", () => {
  it("não deixa a planta sair do quadro", () => {
    expect(clampTranslation({ scale: 2, translateX: 500, translateY: -500 }, 200, 100)).toEqual({
      scale: 2,
      translateX: 100,
      translateY: -50,
    });
  });

  it("sem zoom, mantém a planta centralizada", () => {
    expect(clampTranslation({ scale: 1, translateX: 30, translateY: 30 }, 200, 100)).toEqual({
      scale: 1,
      translateX: 0,
      translateY: 0,
    });
  });
});

describe("focusOn", () => {
  it("centraliza a sala com zoom", () => {
    const transform = focusOn({ x: 40, y: 40, width: 20, height: 20 }, 200, 200);
    // Centro da sala (50, 50) vai para o centro do quadro (100, 100): (100 - 50) * scale.
    expect(transform.scale).toBe(MAX_SCALE);
    expect(transform.translateX).toBe(250);
    expect(transform.translateY).toBe(250);
  });

  it("usa zoom mínimo de 2x e respeita as bordas", () => {
    const transform = focusOn({ x: 0, y: 0, width: 200, height: 200 }, 200, 200);
    expect(transform).toEqual({ scale: 2, translateX: 0, translateY: 0 });

    const canto = focusOn({ x: 0, y: 0, width: 10, height: 10 }, 200, 200);
    expect(canto.translateX).toBe((200 * (canto.scale - 1)) / 2);
  });
});
