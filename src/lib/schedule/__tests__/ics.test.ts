import { escapeIcsText, gerarIcs } from "@/lib/schedule/ics";
import { makeDisciplina } from "@/test-utils/disciplinas";

// Semestre de 2026-08-10 (segunda) a 2026-12-18 (sexta), datas gravadas às 03:00Z.
const semestre = {
  dataInicio: "2026-08-10T03:00:00.000Z",
  dataFim: "2026-12-18T03:00:00.000Z",
};
const agora = new Date("2026-11-25T12:00:00Z");

describe("gerarIcs", () => {
  const ics = gerarIcs(
    [
      makeDisciplina({ id: "a", disciplinaNome: "Cálculo I", horario: "35T23" }),
      makeDisciplina({ id: "b", disciplinaNome: "Sem horário", horario: null }),
    ],
    semestre,
    { a: "CI 106" },
    agora
  );

  it("cria um evento semanal por dia de aula", () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART;TZID=America/Fortaleza:20260811T140000");
    expect(ics).toContain("DTEND;TZID=America/Fortaleza:20260811T160000");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20261219T025959Z");
    expect(ics).toContain("DTSTART;TZID=America/Fortaleza:20260813T140000");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20261219T025959Z");
  });

  it("inclui nome, sala, descrição e fuso", () => {
    expect(ics).toContain("SUMMARY:Cálculo I");
    expect(ics).toContain("LOCATION:CI 106");
    expect(ics).toContain("DESCRIPTION:Código: CI001\\nTurma: 01\\nDocente: Prof. Ana");
    expect(ics).toContain("BEGIN:VTIMEZONE");
    expect(ics).toContain(`DTSTAMP:20261125T120000Z`);
  });

  it("usa CRLF e termina com quebra de linha", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("dobra linhas com mais de 75 caracteres", () => {
    const longo = gerarIcs(
      [makeDisciplina({ disciplinaNome: "N".repeat(120) })],
      semestre,
      {},
      agora
    );
    for (const line of longo.split("\r\n")) {
      expect(line.length).toBeLessThanOrEqual(75);
    }
    expect(longo).toContain("\r\n N");
  });

  it("gera um calendário sem eventos quando não há horários", () => {
    expect(gerarIcs([], semestre, {}, agora)).not.toContain("BEGIN:VEVENT");
  });
});

describe("escapeIcsText", () => {
  it("escapa caracteres especiais da RFC 5545", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });
});
