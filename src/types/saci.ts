/** Turma alocada em uma sala na oferta publicada do SACI. */
export type SaciTurma = {
  id: number;
  codigo: string;
  turma: string;
  horario: string;
  /** Bloco e nome da sala, ex.: `CI` e `106`. */
  bloco: string;
  sala: string;
};

export type SaciAlocacao = {
  /** Semestre da oferta, ex.: `2026.2`. */
  semestre: string;
  turmas: SaciTurma[];
};

/** Resposta de `GET https://sa.ci.ufpb.br/api/paas/center?id=<sigla>` (campos usados). */
export type SaciCenterResponse = {
  sigla: string;
  status: string;
  description: string;
  solution: {
    solution: {
      bloco: string;
      nome: string;
      classes: { id: number; codigo: string; turma: string; horario: string }[];
    }[];
  };
};
