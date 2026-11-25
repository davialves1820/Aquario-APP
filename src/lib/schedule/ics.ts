import { parseHorario } from "@/lib/schedule/horario";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

/** João Pessoa: UTC−3 o ano todo (sem horário de verão). */
const TZID = "America/Fortaleza";
const UTC_OFFSET_HOURS = 3;
const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

export type SemestreDatas = {
  /** ISO 8601 (as datas do calendário acadêmico vêm à meia-noite de Brasília, 03:00Z). */
  dataInicio: string;
  dataFim: string;
};

const pad = (value: number) => String(value).padStart(2, "0");

/** Data de calendário (no fuso de João Pessoa) de um instante ISO. */
function localDate(iso: string): Date {
  const shifted = new Date(new Date(iso).getTime() - UTC_OFFSET_HOURS * 60 * 60 * 1000);
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}

const formatDate = (date: Date) =>
  `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;

const formatUtc = (date: Date) =>
  `${formatDate(date)}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;

/** Escapa texto conforme a RFC 5545 (barra, vírgula, ponto e vírgula e quebras de linha). */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Dobra linhas longas (máximo de 75 caracteres; continuação começa com espaço). */
function fold(line: string): string {
  const chunks: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    chunks.push(rest.slice(0, 74));
    rest = rest.slice(74);
  }
  chunks.push(rest);
  return chunks.join("\r\n ");
}

/**
 * Arquivo `.ics` com um evento semanal por bloco de aula, do início ao fim do semestre.
 * Disciplinas sem horário válido ficam de fora. `salas` mapeia o id da disciplina para a sala.
 */
export function gerarIcs(
  disciplinas: DisciplinaSemestre[],
  semestre: SemestreDatas,
  salas: Record<string, string> = {},
  agora: Date = new Date()
): string {
  const inicio = localDate(semestre.dataInicio);
  const fim = localDate(semestre.dataFim);
  // Último instante do último dia letivo, em UTC.
  const until = new Date(fim.getTime() + (24 + UTC_OFFSET_HOURS) * 60 * 60 * 1000 - 1000);

  const eventos = disciplinas.flatMap(disciplina =>
    parseHorario(disciplina.horario).map(aula => {
      const weekday = aula.day - 1; // SIGAA: 1 = domingo
      const primeiro = new Date(inicio);
      primeiro.setUTCDate(inicio.getUTCDate() + ((weekday - inicio.getUTCDay() + 7) % 7));
      const data = formatDate(primeiro);
      const sala = salas[disciplina.id];
      const descricao = [
        `Código: ${disciplina.disciplinaCodigo}`,
        disciplina.turma ? `Turma: ${disciplina.turma}` : null,
        disciplina.docente ? `Docente: ${disciplina.docente}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      return [
        "BEGIN:VEVENT",
        `UID:${disciplina.id}-${aula.day}-${aula.start.replace(":", "")}@aquarioufpb.com`,
        `DTSTAMP:${formatUtc(agora)}`,
        `DTSTART;TZID=${TZID}:${data}T${aula.start.replace(":", "")}00`,
        `DTEND;TZID=${TZID}:${data}T${aula.end.replace(":", "")}00`,
        `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[weekday]};UNTIL=${formatUtc(until)}`,
        `SUMMARY:${escapeIcsText(disciplina.disciplinaNome)}`,
        sala ? `LOCATION:${escapeIcsText(sala)}` : null,
        `DESCRIPTION:${escapeIcsText(descricao)}`,
        "END:VEVENT",
      ].filter((line): line is string => line !== null);
    })
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Aquario UFPB//Aquario App//PT-BR",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Minhas disciplinas (Aquário)",
    "BEGIN:VTIMEZONE",
    `TZID:${TZID}`,
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0300",
    "TZOFFSETTO:-0300",
    "TZNAME:-03",
    "END:STANDARD",
    "END:VTIMEZONE",
    ...eventos.flat(),
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n")
    .concat("\r\n");
}
