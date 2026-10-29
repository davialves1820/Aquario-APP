import { buildWeeklySchedule, getProximaAula, parseHorario } from "@/lib/schedule/horario";
import { makeDisciplina } from "@/test-utils/disciplinas";

// 2026-11-02 é segunda-feira.
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 10, day, hours, minutes);

describe("parseHorario", () => {
  it("junta blocos consecutivos no mesmo dia", () => {
    expect(parseHorario("35T23")).toEqual([
      { day: 3, start: "14:00", end: "16:00" },
      { day: 5, start: "14:00", end: "16:00" },
    ]);
  });

  it("aceita vários turnos e horários da noite", () => {
    expect(parseHorario("6M12 2N12")).toEqual([
      { day: 2, start: "19:00", end: "20:40" },
      { day: 6, start: "07:00", end: "09:00" },
    ]);
  });

  it("mantém blocos separados quando não são consecutivos", () => {
    expect(parseHorario("2M16")).toEqual([
      { day: 2, start: "07:00", end: "08:00" },
      { day: 2, start: "12:00", end: "13:00" },
    ]);
  });

  it("ignora vazio, nulo e blocos inexistentes", () => {
    expect(parseHorario(null)).toEqual([]);
    expect(parseHorario("")).toEqual([]);
    expect(parseHorario("texto")).toEqual([]);
    expect(parseHorario("2N9")).toEqual([]);
  });
});

describe("buildWeeklySchedule", () => {
  it("agrupa por dia, ordena por horário e põe o domingo no fim", () => {
    const calculo = makeDisciplina({ id: "a", disciplinaNome: "Cálculo", horario: "35T23" });
    const fisica = makeDisciplina({ id: "b", disciplinaNome: "Física", horario: "3M12 1T1" });

    const dias = buildWeeklySchedule([calculo, fisica]);

    expect(dias.map(d => d.label)).toEqual(["Terça", "Quinta", "Domingo"]);
    expect(dias[0]?.aulas.map(a => a.disciplina.disciplinaNome)).toEqual(["Física", "Cálculo"]);
  });

  it("retorna vazio sem horários", () => {
    expect(buildWeeklySchedule([makeDisciplina({ horario: null })])).toEqual([]);
  });
});

describe("getProximaAula", () => {
  const disciplinas = [
    makeDisciplina({ id: "a", disciplinaNome: "Cálculo", horario: "35T23" }),
    makeDisciplina({ id: "b", disciplinaNome: "Física", horario: "6M12" }),
  ];

  it("escolhe a próxima aula do dia", () => {
    const proxima = getProximaAula(disciplinas, at(3, 10));

    expect(proxima?.disciplina.disciplinaNome).toBe("Cálculo");
    expect(proxima).toMatchObject({ day: 3, start: "14:00", emAndamento: false });
  });

  it("marca a aula em andamento", () => {
    const proxima = getProximaAula(disciplinas, at(3, 15));

    expect(proxima).toMatchObject({ day: 3, emAndamento: true });
  });

  it("segue para o próximo dia com aula", () => {
    expect(getProximaAula(disciplinas, at(3, 16, 30))?.day).toBe(5);
    expect(getProximaAula(disciplinas, at(5, 17))?.disciplina.disciplinaNome).toBe("Física");
  });

  it("dá a volta na semana", () => {
    // Sexta (6/11) 10h: acabou a última aula; a próxima é terça.
    expect(getProximaAula(disciplinas, at(6, 10))?.day).toBe(3);
  });

  it("retorna null sem horários", () => {
    expect(getProximaAula([], at(2, 8))).toBeNull();
    expect(getProximaAula([makeDisciplina({ horario: null })], at(2, 8))).toBeNull();
  });
});
