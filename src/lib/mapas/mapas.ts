import rawData from "@/content/mapas.json";
import type { Building, Floor, MapsData, Professor, Room, RoomType } from "@/types/mapa";

/** Dados dos mapas empacotados no app: funcionam sem internet. */
export const mapsData = rawData as MapsData;

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  classroom: "Sala de aula",
  "lab-class": "Laboratório de aula",
  "lab-research": "Laboratório de pesquisa",
  "professor-office": "Sala de professor",
  "institutional-office": "Setor administrativo",
  bathroom: "Banheiro",
  corridor: "Corredor",
  stairs: "Escada",
  library: "Biblioteca",
  "shared-space": "Espaço comum",
  other: "Outro",
};

/** Circulação não entra na busca nem pode ser selecionada. */
export function isSelectable(room: Room): boolean {
  return room.type !== "corridor" && room.type !== "stairs";
}

export type RoomRef = { building: Building; floor: Floor; room: Room };

export function allRooms(data: MapsData = mapsData): RoomRef[] {
  return data.buildings.flatMap(building =>
    building.floors.flatMap(floor => floor.rooms.map(room => ({ building, floor, room })))
  );
}

export function professorsOf(room: Room, data: MapsData = mapsData): Professor[] {
  return (room.professors ?? []).flatMap(id => {
    const professor = data.professors[id];
    return professor ? [professor] : [];
  });
}

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Compara nomes de sala ignorando espaços, hífens e acentos: `CI T07` = `ci-t07`. */
function compact(texto: string): string {
  return semAcento(texto).replace(/[\s\-_.]+/g, "");
}

/**
 * Busca por nome da sala, descrição, professores e laboratórios. Nome exato vem primeiro,
 * depois o que começa com o termo.
 */
export function searchRooms(query: string, data: MapsData = mapsData): RoomRef[] {
  const termo = semAcento(query.trim());
  if (!termo) {
    return [];
  }
  const termoCompacto = compact(query);
  const score = ({ room }: RoomRef) => {
    const local = compact(room.location);
    if (local === termoCompacto) {
      return 0;
    }
    return local.startsWith(termoCompacto) ? 1 : 2;
  };
  return allRooms(data)
    .filter(({ room }) => isSelectable(room))
    .filter(({ room }) => {
      const campos = [
        room.location,
        room.description ?? "",
        ...(room.labs ?? []),
        ...professorsOf(room, data).map(professor => professor.name),
      ];
      return (
        campos.some(campo => semAcento(campo).includes(termo)) ||
        compact(room.location).includes(termoCompacto)
      );
    })
    .sort((a, b) => score(a) - score(b) || a.room.location.localeCompare(b.room.location, "pt-BR"));
}

/**
 * Sala do mapa para o nome vindo do SACI (M02), ex.: `CI 106` ou `T 07`.
 * O SACI às vezes omite o bloco `CI`; nesse caso tenta com o prefixo.
 */
export function findRoomByName(nome: string, data: MapsData = mapsData): RoomRef | null {
  const alvo = compact(nome);
  if (!alvo) {
    return null;
  }
  const candidatos = allRooms(data).filter(({ room }) => isSelectable(room));
  return (
    candidatos.find(({ room }) => compact(room.location) === alvo) ??
    candidatos.find(({ room }) => compact(room.location) === `ci${alvo}`) ??
    null
  );
}

export function findRoomById(id: string, data: MapsData = mapsData): RoomRef | null {
  return allRooms(data).find(({ room }) => room.id === id) ?? null;
}
