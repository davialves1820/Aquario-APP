import { buildSalas, resolveSala } from "@/lib/schedule/salas";
import { makeDisciplina } from "@/test-utils/disciplinas";
import type { SaciTurma } from "@/types/saci";

const turma = (overrides: Partial<SaciTurma> = {}): SaciTurma => ({
  id: 100,
  codigo: "CI001",
  nome: "Cálculo I",
  turma: "01",
  docente: "",
  horario: "35T23",
  bloco: "CI",
  sala: "106",
  ...overrides,
});

describe("resolveSala", () => {
  it("usa a turma cujo id bate com codigoPaas", () => {
    const turmas = [turma({ id: 1, sala: "101" }), turma({ id: 2, sala: "202" })];
    expect(resolveSala(makeDisciplina({ codigoPaas: 2, turma: null }), turmas)).toBe("CI 202");
  });

  it("recupera a sala quando o id mudou mas há um único candidato", () => {
    expect(resolveSala(makeDisciplina({ codigoPaas: 999 }), [turma()])).toBe("CI 106");
  });

  it("não chuta quando há candidatos ambíguos", () => {
    const turmas = [turma({ id: 1 }), turma({ id: 2, sala: "202" })];
    expect(resolveSala(makeDisciplina({ codigoPaas: null }), turmas)).toBeNull();
  });

  it("aceita código composto do SACI", () => {
    expect(resolveSala(makeDisciplina(), [turma({ codigo: "CI000/ci001" })])).toBe("CI 106");
  });

  it("descarta turma com horário diferente do salvo", () => {
    expect(resolveSala(makeDisciplina(), [turma({ horario: "24M12" })])).toBeNull();
  });

  it("descarta turma de outro número", () => {
    expect(resolveSala(makeDisciplina({ turma: "02" }), [turma()])).toBeNull();
  });

  it("retorna null para sala sem nome", () => {
    expect(resolveSala(makeDisciplina(), [turma({ sala: " " })])).toBeNull();
  });
});

describe("buildSalas", () => {
  it("indexa por id da disciplina e ignora as sem sala", () => {
    const salas = buildSalas(
      [makeDisciplina({ id: "a" }), makeDisciplina({ id: "b", disciplinaCodigo: "XX999" })],
      [turma()]
    );
    expect(salas).toEqual({ a: "CI 106" });
  });
});
