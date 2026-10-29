import type { EventoCalendario } from "@/types/calendario-academico";

/** Evento do calendário com valores padrão, para testes. */
export function makeEvento(overrides: Partial<EventoCalendario> = {}): EventoCalendario {
  return {
    id: "e1",
    descricao: "Rematrícula dos Discentes no SIGAA (Online)",
    dataInicio: "2026-11-10T03:00:00.000Z",
    dataFim: "2026-11-11T03:00:00.000Z",
    categoria: "REMATRICULA",
    semestreId: "s1",
    ...overrides,
  };
}
