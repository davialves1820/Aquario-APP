import { emptyDraft, type PlannerSolution } from "@/lib/planejador/planner/types";
import { DIAS, celula, janelasIndisponiveis } from "@/lib/planejamento/disponibilidade";
import {
  disciplinasComOferta,
  montarEntrada,
  resumoSolucao,
  selecoesParaGrade,
  semestresParaPlanejar,
} from "@/lib/planejamento/entrada";
import { makeGoal, makeOffer } from "@/test-utils/planejador";

describe("disponibilidade", () => {
  it("converte turnos bloqueados em janelas indisponíveis", () => {
    expect(janelasIndisponiveis(new Set([celula(1, "M"), celula(5, "N")]))).toEqual([
      { day: 1, start: 420, end: 780, kind: "unavailable" },
      { day: 5, start: 1140, end: 1340, kind: "unavailable" },
    ]);
    expect(janelasIndisponiveis(new Set())).toEqual([]);
    expect(DIAS).toHaveLength(6);
  });
});

describe("semestresParaPlanejar", () => {
  it("oferece o semestre anterior e o próximo", () => {
    expect(semestresParaPlanejar("2027.1")).toEqual(["2026.2", "2027.1"]);
    expect(semestresParaPlanejar("2026.2")).toEqual(["2026.1", "2026.2"]);
  });
});

describe("disciplinasComOferta", () => {
  const ofertas = [
    makeOffer({ code: "CI002" }),
    makeOffer({ code: "CI010" }),
    makeOffer({ code: "OPT1" }),
  ];

  it("mantém as não concluídas com turma e pré-requisito possível, obrigatórias antes", () => {
    const goals = [
      makeGoal({ code: "OPT1", name: "Optativa", period: 0, curricularRequired: false }),
      makeGoal({
        code: "CI002",
        name: "Cálculo II",
        period: 2,
        prerequisite: { kind: "code", code: "CI001" },
      }),
      makeGoal({ code: "CI001", completed: true }),
      makeGoal({ code: "CI003", name: "Sem turma", period: 2 }),
      makeGoal({
        code: "CI010",
        name: "Bloqueada",
        period: 3,
        prerequisite: { kind: "code", code: "CI009" },
      }),
    ];

    expect(disciplinasComOferta(goals, ofertas, ["CI001"]).map(g => g.code)).toEqual([
      "CI002",
      "OPT1",
    ]);
  });

  it("aceita turma de disciplina equivalente e pré-requisito desconhecido", () => {
    const goals = [
      makeGoal({
        code: "NOVA",
        equivalents: ["CI010"],
        prerequisite: { kind: "unknown", raw: "?" },
      }),
    ];
    expect(disciplinasComOferta(goals, ofertas)).toHaveLength(1);
  });
});

describe("montarEntrada", () => {
  it("normaliza códigos e usa prioridade opcional por padrão", () => {
    const entrada = montarEntrada({
      semester: "2026.2",
      courseId: "1626669",
      goals: [makeGoal({ code: " ci001 " }), makeGoal({ code: "CI002" })],
      prioridades: { CI002: "required" },
      offers: [makeOffer()],
      janelas: [],
      settings: emptyDraft("2026.2").settings,
      completedCodes: ["X"],
    });

    expect(entrada.goals.map(g => [g.code, g.priority])).toEqual([
      ["CI001", "optional"],
      ["CI002", "required"],
    ]);
    expect(entrada).toMatchObject({
      fixedOfferIds: [],
      assumedPassedCodes: [],
      completedCodes: ["X"],
    });
  });
});

describe("opção", () => {
  const solucao = {
    id: "s1",
    selections: [
      { goal: makeGoal(), offer: makeOffer({ teacher: "" }), conditional: [] },
      {
        goal: makeGoal({ code: "CI002" }),
        offer: makeOffer({ code: "CI002", section: "03" }),
        conditional: [],
      },
    ],
    score: [],
    workload: 120,
    days: 2,
    gapMinutes: 90,
    reserved: 2,
    conditional: [],
    omitted: [],
  } satisfies PlannerSolution;

  it("converte as turmas para Minhas Disciplinas", () => {
    expect(selecoesParaGrade(solucao)).toEqual([
      { codigoDisciplina: "CI001", turma: "01", docente: null, horario: "24M12" },
      { codigoDisciplina: "CI002", turma: "03", docente: "Ana Souza", horario: "24M12" },
    ]);
  });

  it("resume carga, dias e janelas", () => {
    expect(resumoSolucao(solucao)).toBe("2 disciplinas · 120 h · 2 dias · 90 min de janela");
    expect(
      resumoSolucao({ ...solucao, selections: [solucao.selections[0]!], days: 1, gapMinutes: 0 })
    ).toBe("1 disciplina · 120 h · 1 dia · sem janelas");
    expect(resumoSolucao({ ...solucao, gapMinutes: 120 })).toContain("2h de janela");
  });
});
