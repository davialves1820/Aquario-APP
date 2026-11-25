import { encontrarConflitos, formatarHorario, horariosConflitam } from "@/lib/schedule/conflitos";
import { makeDisciplina } from "@/test-utils/disciplinas";

describe("horariosConflitam", () => {
  it("detecta blocos no mesmo dia e hora", () => {
    expect(horariosConflitam("35T23", "3T34")).toBe(true);
    expect(horariosConflitam("35T23", "24T23")).toBe(false);
  });

  it("não considera conflito aulas que só se encostam", () => {
    expect(horariosConflitam("2M12", "2M34")).toBe(false);
  });

  it("ignora horários vazios ou inválidos", () => {
    expect(horariosConflitam(null, "35T23")).toBe(false);
    expect(horariosConflitam("xyz", "35T23")).toBe(false);
  });
});

describe("encontrarConflitos", () => {
  const calculo = makeDisciplina({ id: "a", horario: "35T23" });
  const fisica = makeDisciplina({ id: "b", disciplinaNome: "Física", horario: "24M12" });

  it("lista as disciplinas em choque", () => {
    expect(encontrarConflitos("5T3", [calculo, fisica])).toEqual([calculo]);
  });

  it("ignora a própria disciplina ao trocar de turma", () => {
    expect(encontrarConflitos("35T23", [calculo, fisica], "a")).toEqual([]);
  });
});

describe("formatarHorario", () => {
  it("agrupa os dias com o mesmo intervalo", () => {
    expect(formatarHorario("35T23")).toBe("Ter e Qui, 14:00–16:00");
    expect(formatarHorario("246M12")).toBe("Seg, Qua e Sex, 07:00–09:00");
  });

  it("separa intervalos diferentes", () => {
    expect(formatarHorario("2M12 4T34")).toBe("Seg, 07:00–09:00 · Qua, 15:00–17:00");
  });

  it("devolve null sem blocos válidos", () => {
    expect(formatarHorario("")).toBeNull();
    expect(formatarHorario("abc")).toBeNull();
  });
});
