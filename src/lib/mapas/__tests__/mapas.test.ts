import {
  allRooms,
  findRoomById,
  findRoomByName,
  isSelectable,
  mapsData,
  professorsOf,
  searchRooms,
} from "@/lib/mapas/mapas";
import type { MapsData, Room } from "@/types/mapa";

const shape = { position: { x: 0, y: 0 }, size: { width: 10, height: 10 } };
const room = (overrides: Partial<Room> & Pick<Room, "id" | "location">): Room => ({
  type: "classroom",
  shapes: [shape],
  ...overrides,
});

const data: MapsData = {
  source: { repository: "aquario-ufpb/aquario-mapas", commit: "abc" },
  professors: {
    "gilberto-farias": { id: "gilberto-farias", name: "Gilberto Farias", sigaa: "https://x" },
  },
  buildings: [
    {
      id: "centro-de-informatica",
      name: "CI",
      floors: [
        {
          id: "ground-floor",
          name: "Térreo",
          level: 0,
          blueprint: { width: 100, height: 100 },
          rooms: [
            room({ id: "ci-t07", location: "CI T07", type: "lab-class" }),
            room({ id: "corredor", location: "Corredor", type: "corridor" }),
          ],
        },
        {
          id: "floor-1",
          name: "1º Andar",
          level: 1,
          blueprint: { width: 100, height: 100 },
          rooms: [
            room({ id: "ci-106", location: "CI 106" }),
            room({ id: "ci-1061", location: "CI 1061" }),
            room({
              id: "ci-110",
              location: "CI 110",
              type: "professor-office",
              professors: ["gilberto-farias", "desconhecido"],
            }),
            room({
              id: "ci-120",
              location: "CI 120",
              type: "lab-research",
              description: "Laboratório de Robótica",
              labs: ["tril"],
            }),
          ],
        },
      ],
    },
  ],
};

describe("busca de salas", () => {
  it("encontra por nome, com o nome exato primeiro", () => {
    expect(searchRooms("ci 106", data).map(ref => ref.room.id)).toEqual(["ci-106", "ci-1061"]);
    expect(searchRooms("CI106", data)[0]?.room.id).toBe("ci-106");
  });

  it("encontra por descrição, professor e laboratório, sem acento", () => {
    expect(searchRooms("robotica", data).map(ref => ref.room.id)).toEqual(["ci-120"]);
    expect(searchRooms("gilberto", data).map(ref => ref.room.id)).toEqual(["ci-110"]);
    expect(searchRooms("TRIL", data).map(ref => ref.room.id)).toEqual(["ci-120"]);
  });

  it("ignora corredores e buscas vazias", () => {
    expect(searchRooms("corredor", data)).toEqual([]);
    expect(searchRooms("  ", data)).toEqual([]);
    expect(isSelectable(room({ id: "e", location: "Escada", type: "stairs" }))).toBe(false);
  });

  it("devolve prédio e andar junto com a sala", () => {
    const [ref] = searchRooms("T07", data);
    expect(ref?.building.name).toBe("CI");
    expect(ref?.floor.name).toBe("Térreo");
  });
});

describe("sala vinda do SACI", () => {
  it("casa o nome exato e completa o bloco CI omitido", () => {
    expect(findRoomByName("CI 106", data)?.room.id).toBe("ci-106");
    expect(findRoomByName("T 07", data)?.room.id).toBe("ci-t07");
  });

  it("retorna null para salas fora dos mapas", () => {
    expect(findRoomByName("LIEPE 04", data)).toBeNull();
    expect(findRoomByName("", data)).toBeNull();
    expect(findRoomByName("Corredor", data)).toBeNull();
  });

  it("encontra pelo id", () => {
    expect(findRoomById("ci-110", data)?.floor.id).toBe("floor-1");
    expect(findRoomById("x", data)).toBeNull();
  });
});

describe("professores", () => {
  it("resolve os ids e ignora professores sem cadastro", () => {
    const sala = findRoomById("ci-110", data)?.room;
    expect(sala && professorsOf(sala, data).map(p => p.name)).toEqual(["Gilberto Farias"]);
  });
});

describe("dados empacotados (src/content/mapas.json)", () => {
  it("tem prédios, andares em ordem e salas com formas", () => {
    expect(mapsData.buildings.map(b => b.id)).toEqual(["centro-de-informatica", "laser"]);
    for (const building of mapsData.buildings) {
      const levels = building.floors.map(f => f.level);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
      for (const floor of building.floors) {
        expect(floor.rooms.length).toBeGreaterThan(0);
        expect(floor.rooms.every(r => r.shapes.length > 0)).toBe(true);
      }
    }
  });

  it("encontra salas reais da oferta do SACI", () => {
    expect(findRoomByName("CI 106")?.room.location).toBe("CI 106");
    expect(findRoomByName("T 07")?.room.location).toBe("CI T07");
    expect(allRooms().length).toBeGreaterThan(50);
  });
});
