export type NaturezaDisciplina = "OBRIGATORIA" | "OPTATIVA" | "COMPLEMENTAR_FLEXIVA";

/** Disciplina de `GET /curriculos/grade?cursoId=`. `preRequisitos` e `equivalencias` são códigos. */
export type GradeDisciplina = {
  id: string;
  disciplinaId: string;
  codigo: string;
  nome: string;
  periodo: number;
  natureza: NaturezaDisciplina;
  cargaHorariaTotal: number | null;
  cargaHorariaTeoria: number | null;
  cargaHorariaPratica: number | null;
  departamento: string | null;
  modalidade: string | null;
  ementa: string | null;
  preRequisitos: string[];
  equivalencias: string[];
};

export type GradeCurricular = {
  curriculoId: string;
  curriculoCodigo: string;
  cursoId: string;
  cursoNome: string;
  disciplinas: GradeDisciplina[];
};

/** Resposta de `GET /usuarios/me/disciplinas` (marcações manuais de concluídas). */
export type DisciplinasConcluidas = {
  disciplinaIds: string[];
};

export type SigaaStatus = "completed" | "enrolled" | "pending" | "unknown";

/**
 * Recorte de `GET /usuarios/me/academico` usado pela grade. O snapshot completo traz notas e
 * identidade; só código e status vão para o cache em disco.
 */
export type SigaaCurriculo = {
  codigo: string;
  componentes: { codigo: string; status: SigaaStatus }[];
};

export type StatusDisciplina = "concluida" | "cursando" | "pendente";

/** Corpo de `POST /usuarios/me/disciplinas/marcar`. `none` remove a marcação manual. */
export type MarcacaoDisciplina = "concluida" | "cursando" | "none";
