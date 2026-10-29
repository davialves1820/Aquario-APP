import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

/** Disciplina do semestre com valores padrão, para testes. */
export function makeDisciplina(overrides: Partial<DisciplinaSemestre> = {}): DisciplinaSemestre {
  return {
    id: "ds1",
    disciplinaId: "d1",
    disciplinaCodigo: "CI001",
    disciplinaNome: "Cálculo I",
    turma: "01",
    docente: "Prof. Ana",
    horario: "35T23",
    codigoPaas: null,
    criadoEm: "2026-03-01T00:00:00.000Z",
    ...overrides,
  };
}
