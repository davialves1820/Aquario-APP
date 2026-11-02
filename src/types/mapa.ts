/**
 * Formato de `src/content/mapas.json`, gerado do repositório aquario-mapas por `npm run sync:mapas`.
 * Espelha `src/lib/client/mapas/types.ts` do site (salas já mescladas com as formas da planta).
 */
export type RoomShape = {
  position: { x: number; y: number };
  size: { width: number; height: number };
};

export type RoomType =
  | "classroom"
  | "lab-class"
  | "lab-research"
  | "professor-office"
  | "institutional-office"
  | "bathroom"
  | "corridor"
  | "stairs"
  | "library"
  | "shared-space"
  | "other";

export type Room = {
  id: string;
  /** Nome exibido, ex.: `CI 312`. */
  location: string;
  type: RoomType;
  description?: string;
  capacity?: number;
  gender?: "male" | "female" | "unisex";
  department?: string;
  /** Slugs de entidades (M05) que ocupam a sala. */
  labs?: string[];
  /** Ids de professores em `professors`. */
  professors?: string[];
  shapes: RoomShape[];
};

export type Floor = {
  id: string;
  name: string;
  level: number;
  blueprint: { width: number; height: number };
  rooms: Room[];
};

export type Building = {
  id: string;
  name: string;
  code?: string;
  floors: Floor[];
};

export type Professor = { id: string; name: string; department?: string; sigaa?: string };

export type MapsData = {
  source: { repository: string; commit: string };
  professors: Record<string, Professor>;
  buildings: Building[];
};
