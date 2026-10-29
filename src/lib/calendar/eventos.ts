import type {
  CategoriaEvento,
  EventoCalendario,
  SemestreLetivo,
} from "@/types/calendario-academico";

export const CATEGORIA_LABEL: Record<CategoriaEvento, string> = {
  MATRICULA_INGRESSANTES: "Matrícula de ingressantes",
  MATRICULA_VETERANOS: "Matrícula de veteranos",
  REMATRICULA: "Rematrícula",
  MATRICULA_EXTRAORDINARIA: "Matrícula extraordinária",
  PONTO_FACULTATIVO: "Ponto facultativo",
  FERIADO: "Feriado",
  EXAMES_FINAIS: "Exames finais",
  REGISTRO_MEDIAS_FINAIS: "Registro de médias",
  COLACAO_DE_GRAU: "Colação de grau",
  INICIO_PERIODO_LETIVO: "Início do período",
  TERMINO_PERIODO_LETIVO: "Término do período",
  OUTRA: "Outras",
};

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Dia de calendário (sem fuso), comparável como número `AAAAMMDD`. */
export type DayKey = number;

/**
 * Dia de uma data do backend. As datas são gravadas à meia-noite de Brasília (03:00Z), então a
 * parte UTC é o dia correto em qualquer fuso do aparelho.
 */
export function toDayKey(iso: string): DayKey {
  const date = new Date(iso);
  return date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
}

/** Dia atual no relógio do aparelho. */
export function todayKey(now: Date = new Date()): DayKey {
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

function parts(key: DayKey) {
  return { year: Math.floor(key / 10000), month: Math.floor((key % 10000) / 100), day: key % 100 };
}

function formatDay(key: DayKey, withMonth = true): string {
  const { month, day } = parts(key);
  const dd = String(day).padStart(2, "0");
  return withMonth ? `${dd}/${String(month).padStart(2, "0")}` : dd;
}

/** `18/08` ou `01/06 a 01/07`. */
export function formatPeriodo(evento: Pick<EventoCalendario, "dataInicio" | "dataFim">): string {
  const start = toDayKey(evento.dataInicio);
  const end = toDayKey(evento.dataFim);
  return start === end ? formatDay(start) : `${formatDay(start)} a ${formatDay(end)}`;
}

/** Já terminou (o último dia do evento ainda conta como "hoje"). */
export function isPast(evento: EventoCalendario, now: Date = new Date()): boolean {
  return toDayKey(evento.dataFim) < todayKey(now);
}

export function sortEventos(eventos: EventoCalendario[]): EventoCalendario[] {
  return [...eventos].sort(
    (a, b) =>
      toDayKey(a.dataInicio) - toDayKey(b.dataInicio) || a.descricao.localeCompare(b.descricao)
  );
}

/** Próximos eventos: em andamento ou futuros, do mais próximo para o mais distante. */
export function getProximos(
  eventos: EventoCalendario[],
  limit = 3,
  now: Date = new Date()
): EventoCalendario[] {
  return sortEventos(eventos)
    .filter(evento => !isPast(evento, now))
    .slice(0, limit);
}

export function filterByCategoria(
  eventos: EventoCalendario[],
  categoria: CategoriaEvento | null
): EventoCalendario[] {
  return categoria ? eventos.filter(evento => evento.categoria === categoria) : eventos;
}

/** Categorias presentes nos eventos, na ordem do enum. */
export function categoriasPresentes(eventos: EventoCalendario[]): CategoriaEvento[] {
  const present = new Set(eventos.map(evento => evento.categoria));
  return (Object.keys(CATEGORIA_LABEL) as CategoriaEvento[]).filter(c => present.has(c));
}

export type MesDoCalendario = {
  /** `AAAA-MM`, usado como chave. */
  key: string;
  label: string;
  eventos: EventoCalendario[];
};

/** Agrupa pelo mês de início, em ordem cronológica. */
export function groupByMes(eventos: EventoCalendario[]): MesDoCalendario[] {
  const meses = new Map<string, MesDoCalendario>();
  for (const evento of sortEventos(eventos)) {
    const { year, month } = parts(toDayKey(evento.dataInicio));
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const mes = meses.get(key) ?? { key, label: `${MONTHS[month - 1]} de ${year}`, eventos: [] };
    mes.eventos.push(evento);
    meses.set(key, mes);
  }
  return [...meses.values()];
}

/** Semestre em curso; fora de um semestre, o próximo e, por fim, o mais recente. */
export function pickSemestre(
  semestres: SemestreLetivo[],
  now: Date = new Date()
): SemestreLetivo | null {
  const today = todayKey(now);
  const byStart = [...semestres].sort((a, b) => toDayKey(a.dataInicio) - toDayKey(b.dataInicio));
  return (
    byStart.find(s => toDayKey(s.dataInicio) <= today && today <= toDayKey(s.dataFim)) ??
    byStart.find(s => toDayKey(s.dataInicio) > today) ??
    byStart.at(-1) ??
    null
  );
}

export { parts as dayParts };
