import type { TimeWindow } from "@/lib/planejador/planner/types";

/** Turnos do SIGAA em minutos desde a meia-noite (manhã 07–13h, tarde 13–19h, noite 19h–22h20). */
export const TURNOS = [
  { id: "M", label: "Manhã", start: 7 * 60, end: 13 * 60 },
  { id: "T", label: "Tarde", start: 13 * 60, end: 19 * 60 },
  { id: "N", label: "Noite", start: 19 * 60, end: 22 * 60 + 20 },
] as const;

export type Turno = (typeof TURNOS)[number]["id"];

/** Dias da grade: `day` segue o solver (0 = domingo, 1 = segunda, ...). */
export const DIAS = [
  { day: 1, label: "Seg" },
  { day: 2, label: "Ter" },
  { day: 3, label: "Qua" },
  { day: 4, label: "Qui" },
  { day: 5, label: "Sex" },
  { day: 6, label: "Sáb" },
] as const;

/** Chave de uma célula da grade, ex.: `2-T` (terça à tarde). */
export const celula = (day: number, turno: Turno) => `${day}-${turno}`;

/** Células marcadas como indisponíveis → janelas `unavailable` do solver (modo "blocked"). */
export function janelasIndisponiveis(bloqueadas: ReadonlySet<string>): TimeWindow[] {
  return DIAS.flatMap(({ day }) =>
    TURNOS.filter(turno => bloqueadas.has(celula(day, turno.id))).map(turno => ({
      day,
      start: turno.start,
      end: turno.end,
      kind: "unavailable" as const,
    }))
  );
}
