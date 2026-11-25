import type { DadosAcademicosResponse, SigaaSnapshot } from "@/types/sigaa";

/** Snapshot do SIGAA com valores fictícios, para testes. */
export function makeSigaaSnapshot(
  overrides: Partial<SigaaSnapshot["payload"]> = {}
): SigaaSnapshot {
  return {
    synchronizedAt: "2026-11-25T17:05:00.000Z",
    payload: {
      identity: {
        matricula: "20260000000",
        sourceCourse: "Ciência da Computação",
        sourceSemester: "2026.2",
      },
      curriculum: {
        code: "CC2023",
        maximumCompletionTerm: "2030.2",
        cra: { value: "8.4215", source: "academic_transcript" },
        progress: [
          {
            description: "Obrigatórias",
            completedHours: 1200,
            totalHours: 2400,
            remainingHours: 1200,
            completedPercent: 50,
          },
        ],
      },
      grades: [
        {
          semester: "2026.1",
          code: "CI001",
          discipline: "Cálculo I",
          units: ["8,0", "7,5"],
          exam: null,
          result: "7,8",
          absences: "2",
          status: "APROVADO",
        },
        {
          semester: "2026.2",
          code: "CI002",
          discipline: "Estruturas de Dados",
          units: [],
          exam: null,
          result: null,
          absences: null,
          status: "MATRICULADO",
        },
      ],
      classes: [
        {
          sourceKey: "t1",
          name: "Estruturas de Dados",
          code: "CI002",
          room: "CI 201",
          scheduleRaw: "24M12",
          deadlines: [{ id: "p1", kind: "task", title: "Lista 3", date: "qua, 26/11 às 23:59" }],
          semester: "2026.2",
        },
      ],
      ...overrides,
    },
  };
}

export function makeDadosAcademicos(
  overrides: Partial<DadosAcademicosResponse> = {}
): DadosAcademicosResponse {
  return {
    connection: { status: "CONNECTED", connectedAt: "2026-11-01T12:00:00.000Z" },
    snapshot: makeSigaaSnapshot(),
    ...overrides,
  };
}
