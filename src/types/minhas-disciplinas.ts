/** Resposta de `GET /usuarios/me/semestres/[semestreId]/disciplinas`. */
export type DisciplinaSemestre = {
  id: string;
  disciplinaId: string;
  disciplinaCodigo: string;
  disciplinaNome: string;
  turma: string | null;
  docente: string | null;
  /** Código de horário do SIGAA, ex.: `35T23` (terça e quinta, 14h–16h). */
  horario: string | null;
  /** Id da turma na oferta do SACI; pode ficar desatualizado se a oferta for republicada. */
  codigoPaas: number | null;
  criadoEm: string;
};

export type SemestreDisciplinas = {
  semestreLetivoId: string | null;
  disciplinas: DisciplinaSemestre[];
};

/** Item de `PUT /usuarios/me/semestres/[semestreId]/disciplinas` (a lista inteira é substituída). */
export type SalvarDisciplinaInput = {
  /** Código da disciplina (ex.: `1107182`); o backend resolve o id e ignora códigos desconhecidos. */
  codigoDisciplina: string;
  turma?: string | null;
  docente?: string | null;
  horario?: string | null;
  codigoPaas?: number | null;
};

export type SalvarDisciplinasResponse = SemestreDisciplinas & {
  /** Códigos que o backend não encontrou e por isso não salvou. */
  skippedCodigos?: string[];
};

/** Item de `GET /disciplinas/search?q=`. */
export type DisciplinaBusca = {
  id: string;
  codigo: string;
  nome: string;
};
