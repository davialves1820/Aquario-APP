import {
  categoriasPresentes,
  filterByCategoria,
  formatPeriodo,
  getProximos,
  groupByMes,
  isPast,
  pickSemestre,
  toDayKey,
  todayKey,
} from "@/lib/calendar/eventos";
import { makeEvento } from "@/test-utils/calendario";

const now = new Date(2026, 10, 10, 12); // 10/11/2026, meio-dia local

describe("datas do calendário", () => {
  it("usa o dia de Brasília gravado em 03:00Z", () => {
    expect(toDayKey("2026-11-10T03:00:00.000Z")).toBe(20261110);
    expect(todayKey(now)).toBe(20261110);
  });

  it("formata período de um dia e de vários dias", () => {
    expect(formatPeriodo(makeEvento({ dataFim: "2026-11-10T03:00:00.000Z" }))).toBe("10/11");
    expect(formatPeriodo(makeEvento())).toBe("10/11 a 11/11");
  });

  it("considera o último dia do evento como não encerrado", () => {
    expect(isPast(makeEvento({ dataFim: "2026-11-10T03:00:00.000Z" }), now)).toBe(false);
    expect(isPast(makeEvento({ dataFim: "2026-11-09T03:00:00.000Z" }), now)).toBe(true);
  });
});

describe("listagem", () => {
  const passado = makeEvento({
    id: "a",
    dataInicio: "2026-09-01T03:00:00.000Z",
    dataFim: "2026-09-01T03:00:00.000Z",
    categoria: "FERIADO",
  });
  const agora = makeEvento({ id: "b" });
  const depois = makeEvento({
    id: "c",
    dataInicio: "2026-12-01T03:00:00.000Z",
    dataFim: "2026-12-01T03:00:00.000Z",
    categoria: "EXAMES_FINAIS",
  });
  const todos = [depois, passado, agora];

  it("retorna os próximos em ordem, sem os encerrados", () => {
    expect(getProximos(todos, 5, now).map(e => e.id)).toEqual(["b", "c"]);
    expect(getProximos(todos, 1, now).map(e => e.id)).toEqual(["b"]);
  });

  it("filtra por categoria e lista só as presentes", () => {
    expect(filterByCategoria(todos, "FERIADO")).toEqual([passado]);
    expect(filterByCategoria(todos, null)).toHaveLength(3);
    expect(categoriasPresentes(todos)).toEqual(["REMATRICULA", "FERIADO", "EXAMES_FINAIS"]);
  });

  it("agrupa por mês em ordem cronológica", () => {
    const meses = groupByMes(todos);

    expect(meses.map(m => m.key)).toEqual(["2026-09", "2026-11", "2026-12"]);
    expect(meses[0]?.label).toBe("setembro de 2026");
    expect(meses[1]?.eventos).toEqual([agora]);
  });
});

describe("pickSemestre", () => {
  const s1 = {
    id: "1",
    nome: "2026.1",
    dataInicio: "2026-04-27T03:00:00Z",
    dataFim: "2026-08-12T03:00:00Z",
  };
  const s2 = {
    id: "2",
    nome: "2026.2",
    dataInicio: "2026-08-28T03:00:00Z",
    dataFim: "2026-12-16T03:00:00Z",
  };

  it("escolhe o semestre em curso", () => {
    expect(pickSemestre([s1, s2], now)?.id).toBe("2");
  });

  it("escolhe o próximo entre semestres e o mais recente depois do último", () => {
    expect(pickSemestre([s1, s2], new Date(2026, 7, 20))?.id).toBe("2");
    expect(pickSemestre([s1, s2], new Date(2027, 0, 20))?.id).toBe("2");
  });

  it("retorna null sem semestres", () => {
    expect(pickSemestre([], now)).toBeNull();
  });
});
