import { filtrarTurmas } from "@/lib/schedule/oferta";
import type { SaciTurma } from "@/types/saci";

const turma = (overrides: Partial<SaciTurma>): SaciTurma => ({
  id: 1,
  codigo: "CI001",
  nome: "Cálculo I",
  turma: "01",
  docente: "Ana Souza",
  horario: "35T23",
  bloco: "CI",
  sala: "106",
  ...overrides,
});

const turmas = [
  turma({ id: 3, codigo: "CI003", nome: "Estruturas de Dados", docente: "Bruno", sala: "201" }),
  turma({ id: 2, turma: "02" }),
  turma({ id: 1 }),
];

describe("filtrarTurmas", () => {
  it("ordena por nome e turma quando não há busca", () => {
    expect(filtrarTurmas(turmas, " ").map(t => t.id)).toEqual([1, 2, 3]);
  });

  it("busca sem diferenciar acentos e maiúsculas", () => {
    expect(filtrarTurmas(turmas, "calculo").map(t => t.id)).toEqual([1, 2]);
  });

  it("busca por docente, código e sala", () => {
    expect(filtrarTurmas(turmas, "bruno").map(t => t.id)).toEqual([3]);
    expect(filtrarTurmas(turmas, "ci003").map(t => t.id)).toEqual([3]);
    expect(filtrarTurmas(turmas, "CI 201").map(t => t.id)).toEqual([3]);
  });

  it("não altera a lista original", () => {
    filtrarTurmas(turmas, "");
    expect(turmas.map(t => t.id)).toEqual([3, 2, 1]);
  });
});
