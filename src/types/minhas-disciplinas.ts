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
