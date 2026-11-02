import {
  applyMarcacoes,
  buildStatusMap,
  filterDisciplinas,
  getDependentes,
  getEstado,
  getPreRequisitos,
  getProgresso,
  groupByPeriodo,
  indexByCodigo,
  normalizeCurriculoCodigo,
} from "@/lib/curriculo/status";
import { makeGrade, makeGradeDisciplina } from "@/test-utils/curriculo";
import type { GradeDisciplina } from "@/types/curriculo";

const { disciplinas } = makeGrade();
const [calculo1, calculo2, calculo3, optativa] = disciplinas as [
  GradeDisciplina,
  GradeDisciplina,
  GradeDisciplina,
  GradeDisciplina,
];
const byCodigo = indexByCodigo(disciplinas);

describe("buildStatusMap", () => {
  it("usa as marcações manuais, com concluída acima de cursando", () => {
    const map = buildStatusMap(disciplinas, ["d-CI001"], ["d-CI001", "d-CI002"], null);

    expect(map.get("d-CI001")).toEqual({ status: "concluida", origem: "manual" });
    expect(map.get("d-CI002")).toEqual({ status: "cursando", origem: "manual" });
    expect(map.get("d-CI003")).toEqual({ status: "pendente", origem: null });
  });

  it("dá prioridade ao status conhecido do SIGAA, inclusive pendente", () => {
    const map = buildStatusMap(disciplinas, ["d-CI001"], [], {
      codigo: "492016",
      componentes: [
        { codigo: "ci001", status: "pending" },
        { codigo: "CI002", status: "completed" },
        { codigo: "CI003", status: "enrolled" },
      ],
    });

    expect(map.get("d-CI001")).toEqual({ status: "pendente", origem: "sigaa" });
    expect(map.get("d-CI002")).toEqual({ status: "concluida", origem: "sigaa" });
    expect(map.get("d-CI003")).toEqual({ status: "cursando", origem: "sigaa" });
  });

  it("preserva a marcação manual quando o SIGAA não sabe o status", () => {
    const sigaa = {
      codigo: "492016",
      componentes: [
        { codigo: "CI001", status: "unknown" as const },
        { codigo: "CI002", status: "unknown" as const },
      ],
    };
    const map = buildStatusMap(disciplinas, ["d-CI001"], [], sigaa);

    expect(map.get("d-CI001")).toEqual({ status: "concluida", origem: "manual" });
    expect(map.get("d-CI002")).toEqual({ status: "pendente", origem: "sigaa" });
  });
});

describe("pré-requisitos", () => {
  it("separa pendentes em disponíveis e bloqueadas pelos pré-requisitos", () => {
    const map = buildStatusMap(disciplinas, ["d-CI001"], [], null);

    expect(getEstado(calculo1, byCodigo, map)).toBe("concluida");
    expect(getEstado(calculo2, byCodigo, map)).toBe("disponivel");
    expect(getEstado(calculo3, byCodigo, map)).toBe("bloqueada");
    expect(getEstado(optativa, byCodigo, map)).toBe("disponivel");
  });

  it("não considera atendido um pré-requisito apenas cursando", () => {
    const map = buildStatusMap(disciplinas, [], ["d-CI001"], null);

    expect(getEstado(calculo1, byCodigo, map)).toBe("cursando");
    expect(getEstado(calculo2, byCodigo, map)).toBe("bloqueada");
  });

  it("não considera atendido um pré-requisito fora da grade", () => {
    const externa = makeGradeDisciplina({ codigo: "CI010", preRequisitos: ["MAT999"] });
    const map = buildStatusMap([externa], [], [], null);

    expect(getPreRequisitos(externa, indexByCodigo([externa]), map)).toEqual([
      { codigo: "MAT999", disciplina: null, status: "pendente" },
    ]);
    expect(getEstado(externa, indexByCodigo([externa]), map)).toBe("bloqueada");
  });

  it("lista as disciplinas que dependem de outra", () => {
    expect(getDependentes(calculo1, disciplinas).map(item => item.codigo)).toEqual(["CI002"]);
    expect(getDependentes(calculo3, disciplinas)).toEqual([]);
  });
});

describe("applyMarcacoes", () => {
  it("aplica marcações pendentes com a exclusividade do backend", () => {
    expect(
      applyMarcacoes(
        ["d1", "d2"],
        ["d3"],
        [
          { disciplinaIds: ["d3"], status: "concluida" },
          { disciplinaIds: ["d1"], status: "cursando" },
          { disciplinaIds: ["d2"], status: "none" },
        ]
      )
    ).toEqual({ concluidaIds: ["d3"], cursandoIds: ["d1"] });
  });

  it("não muda nada sem marcações pendentes", () => {
    expect(applyMarcacoes(["d1"], ["d2"], [])).toEqual({
      concluidaIds: ["d1"],
      cursandoIds: ["d2"],
    });
  });
});

describe("getProgresso", () => {
  it("conta só as obrigatórias concluídas", () => {
    const map = buildStatusMap(disciplinas, ["d-CI001", "d-CI900"], [], null);

    expect(getProgresso(disciplinas, map)).toEqual({ concluidas: 1, total: 3, percentual: 33 });
  });

  it("retorna zero sem obrigatórias", () => {
    expect(getProgresso([optativa], new Map())).toEqual({
      concluidas: 0,
      total: 0,
      percentual: 0,
    });
  });
});

describe("organização", () => {
  it("agrupa por período com as optativas no fim", () => {
    expect(groupByPeriodo(disciplinas).map(section => section.title)).toEqual([
      "1º período",
      "2º período",
      "3º período",
      "Optativas e sem período",
    ]);
  });

  it("busca por nome sem acento ou por código", () => {
    expect(filterDisciplinas(disciplinas, "calculo ii").map(item => item.codigo)).toEqual([
      "CI002",
      "CI003",
    ]);
    expect(filterDisciplinas(disciplinas, "ci900")).toEqual([optativa]);
    expect(filterDisciplinas(disciplinas, "  ")).toHaveLength(4);
  });

  it("normaliza o rótulo de currículo do SIGAA", () => {
    expect(normalizeCurriculoCodigo("492016 - 2016.2")).toBe("492016");
    expect(normalizeCurriculoCodigo(" 492016 ")).toBe("492016");
  });
});
