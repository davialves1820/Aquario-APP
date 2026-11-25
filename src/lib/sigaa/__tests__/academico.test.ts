import {
  agruparNotas,
  formatarCra,
  formatarSincronizacao,
  listarPrazos,
} from "@/lib/sigaa/academico";
import { makeSigaaSnapshot } from "@/test-utils/sigaa";

const { grades, classes } = makeSigaaSnapshot().payload;

describe("formatarCra", () => {
  it("usa vírgula e duas casas", () => {
    expect(formatarCra("8.4215")).toBe("8,42");
    expect(formatarCra("10")).toBe("10,00");
  });

  it("devolve null sem valor válido", () => {
    expect(formatarCra(null)).toBeNull();
    expect(formatarCra(" ")).toBeNull();
    expect(formatarCra("abc")).toBeNull();
  });
});

describe("agruparNotas", () => {
  it("agrupa por semestre, do mais recente ao mais antigo", () => {
    expect(agruparNotas(grades).map(g => g.semestre)).toEqual(["2026.2", "2026.1"]);
  });

  it("ordena as disciplinas pelo nome dentro do semestre", () => {
    const [grupo] = agruparNotas([
      { ...grades[0]!, discipline: "Redes" },
      { ...grades[0]!, discipline: "Álgebra", code: "X" },
    ]);
    expect(grupo?.notas.map(n => n.discipline)).toEqual(["Álgebra", "Redes"]);
  });
});

describe("listarPrazos", () => {
  it("achata os prazos das turmas com o nome da turma", () => {
    expect(listarPrazos(classes)).toEqual([
      {
        id: "p1",
        kind: "task",
        title: "Lista 3",
        date: "qua, 26/11 às 23:59",
        turma: "Estruturas de Dados",
      },
    ]);
  });

  it("ignora turmas sem prazos", () => {
    expect(listarPrazos([{ ...classes[0]!, deadlines: undefined }])).toEqual([]);
  });
});

describe("formatarSincronizacao", () => {
  it("mostra data e hora no fuso de João Pessoa", () => {
    expect(formatarSincronizacao("2026-11-25T17:05:00.000Z")).toBe("25/11/2026 às 14:05");
  });
});
