import type { GradeCurricular, GradeDisciplina } from "@/types/curriculo";

/** Disciplina da grade com valores padrão, para testes. */
export function makeGradeDisciplina(overrides: Partial<GradeDisciplina> = {}): GradeDisciplina {
  const codigo = overrides.codigo ?? "CI001";
  return {
    id: `cd-${codigo}`,
    disciplinaId: `d-${codigo}`,
    codigo,
    nome: "Cálculo I",
    periodo: 1,
    natureza: "OBRIGATORIA",
    cargaHorariaTotal: 60,
    cargaHorariaTeoria: 60,
    cargaHorariaPratica: null,
    departamento: null,
    modalidade: null,
    ementa: null,
    preRequisitos: [],
    equivalencias: [],
    ...overrides,
  };
}

/** Grade pequena: CI001 → CI002 → CI003, mais uma optativa sem período. */
export function makeGrade(): GradeCurricular {
  return {
    curriculoId: "cur1",
    curriculoCodigo: "492016",
    cursoId: "k1",
    cursoNome: "Ciência da Computação",
    disciplinas: [
      makeGradeDisciplina({ codigo: "CI001", nome: "Cálculo I", periodo: 1 }),
      makeGradeDisciplina({
        codigo: "CI002",
        nome: "Cálculo II",
        periodo: 2,
        preRequisitos: ["CI001"],
      }),
      makeGradeDisciplina({
        codigo: "CI003",
        nome: "Cálculo III",
        periodo: 3,
        preRequisitos: ["CI002"],
      }),
      makeGradeDisciplina({
        codigo: "CI900",
        nome: "Tópicos Especiais",
        periodo: 0,
        natureza: "OPTATIVA",
      }),
    ],
  };
}
