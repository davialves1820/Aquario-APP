/**
 * Recorte de `GET /usuarios/me/academico` (estado importado do SIGAA) usado na tela de dados
 * acadêmicos. Espelha `ImportedAcademicState` e `sigaa-academic.ts` do repositório web.
 */
export type SigaaStatusConexao = "PENDING" | "CONNECTED" | "DISCONNECTED";

export type SigaaProgresso = {
  description: string;
  completedHours: number;
  totalHours: number;
  remainingHours: number;
  completedPercent: number;
};

export type SigaaNota = {
  semester: string;
  code: string;
  discipline: string;
  units: string[];
  exam: string | null;
  result: string | null;
  absences: string | null;
  status: string | null;
};

export type SigaaPrazo = {
  id: string;
  kind: string;
  title: string;
  /** Texto do portal, ex.: `qua, 12/11 às 23:59` (sem ano, às vezes). */
  date: string;
};

export type SigaaTurma = {
  sourceKey: string;
  name: string;
  code: string | null;
  room: string | null;
  scheduleRaw: string | null;
  deadlines?: SigaaPrazo[];
  semester: string | null;
};

export type SigaaSnapshot = {
  synchronizedAt: string;
  payload: {
    identity: { matricula: string; sourceCourse: string | null; sourceSemester: string | null };
    curriculum: {
      code: string;
      maximumCompletionTerm: string | null;
      cra: { value: string | null; source: "academic_transcript" | "unavailable" };
      progress: SigaaProgresso[];
    };
    grades: SigaaNota[];
    classes: SigaaTurma[];
  };
};

export type DadosAcademicosResponse = {
  connection: { status: SigaaStatusConexao; connectedAt: string | null } | null;
  snapshot: SigaaSnapshot | null;
};
