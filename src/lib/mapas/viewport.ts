import type { RoomShape } from "@/types/mapa";

export const MIN_SCALE = 1;
export const MAX_SCALE = 5;

export function clamp(value: number, min: number, max: number): number {
  "worklet";
  return Math.min(Math.max(value, min), max);
}

/** Menor retângulo que contém todas as formas de uma sala (coordenadas da planta). */
export function boundsOf(shapes: readonly RoomShape[]) {
  const xs = shapes.flatMap(s => [s.position.x, s.position.x + s.size.width]);
  const ys = shapes.flatMap(s => [s.position.y, s.position.y + s.size.height]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Maior forma da sala, onde o rótulo cabe melhor. */
export function largestShape(shapes: readonly RoomShape[]): RoomShape | undefined {
  return [...shapes].sort((a, b) => b.size.width * b.size.height - a.size.width * a.size.height)[0];
}

export type Transform = { scale: number; translateX: number; translateY: number };

/**
 * Translação máxima para a planta (de `width`×`height` na tela, com escala aplicada a partir do
 * centro) não sair do quadro.
 */
export function clampTranslation(transform: Transform, width: number, height: number): Transform {
  "worklet";
  const maxX = (width * (transform.scale - 1)) / 2;
  const maxY = (height * (transform.scale - 1)) / 2;
  return {
    scale: transform.scale,
    translateX: clamp(transform.translateX, -maxX, maxX),
    translateY: clamp(transform.translateY, -maxY, maxY),
  };
}

/**
 * Transformação que centraliza `rect` (em pixels da tela, sem zoom) num quadro `width`×`height`,
 * com zoom suficiente para destacá-lo sem passar de `MAX_SCALE`.
 */
export function focusOn(
  rect: { x: number; y: number; width: number; height: number },
  width: number,
  height: number
): Transform {
  const fit = Math.min(width / Math.max(rect.width, 1), height / Math.max(rect.height, 1)) * 0.5;
  const scale = clamp(fit, 2, MAX_SCALE);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return clampTranslation(
    { scale, translateX: (width / 2 - cx) * scale, translateY: (height / 2 - cy) * scale },
    width,
    height
  );
}
