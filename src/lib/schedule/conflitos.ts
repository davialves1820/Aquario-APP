import { DAY_NAMES, parseHorario, type Aula } from "@/lib/schedule/horario";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

const toMinutes = (time: string) => {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
};

const overlaps = (a: Aula, b: Aula) =>
  a.day === b.day && toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);

/** `true` se algum bloco dos dois códigos de horário do SIGAA cai no mesmo dia e hora. */
export function horariosConflitam(a: string | null | undefined, b: string | null | undefined) {
  const aulasB = parseHorario(b);
  return parseHorario(a).some(aula => aulasB.some(outra => overlaps(aula, outra)));
}

/** Disciplinas da grade cujo horário bate com `horario` (ignorando a de id `ignorarId`). */
export function encontrarConflitos(
  horario: string | null | undefined,
  disciplinas: DisciplinaSemestre[],
  ignorarId?: string
): DisciplinaSemestre[] {
  return disciplinas.filter(
    disciplina => disciplina.id !== ignorarId && horariosConflitam(horario, disciplina.horario)
  );
}

const SHORT_DAY: Record<number, string> = {
  1: "Dom",
  2: "Seg",
  3: "Ter",
  4: "Qua",
  5: "Qui",
  6: "Sex",
  7: "Sáb",
};

/**
 * Horário legível: dias com o mesmo intervalo são agrupados, ex.: `35T23` → "Ter e Qui, 14:00–16:00".
 * Devolve `null` quando o código não tem nenhum bloco válido.
 */
export function formatarHorario(horario: string | null | undefined): string | null {
  const grupos = new Map<string, number[]>();
  for (const aula of parseHorario(horario)) {
    const intervalo = `${aula.start}–${aula.end}`;
    grupos.set(intervalo, [...(grupos.get(intervalo) ?? []), aula.day]);
  }
  if (grupos.size === 0) {
    return null;
  }
  return [...grupos.entries()]
    .map(([intervalo, dias]) => {
      const nomes = dias.map(day => SHORT_DAY[day] ?? DAY_NAMES[day] ?? String(day));
      const lista =
        nomes.length > 1
          ? `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`
          : nomes[0];
      return `${lista}, ${intervalo}`;
    })
    .join(" · ");
}
