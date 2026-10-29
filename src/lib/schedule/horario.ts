import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

/** Dia da semana no padrão do SIGAA: 1 = domingo, 2 = segunda, ... 7 = sábado. */
export type Aula = { day: number; start: string; end: string };

export type AulaDaDisciplina = Aula & { disciplina: DisciplinaSemestre };

export type ProximaAula = AulaDaDisciplina & {
  /** `true` se a aula já começou e ainda não terminou. */
  emAndamento: boolean;
};

export type DiaDaGrade = { day: number; label: string; aulas: AulaDaDisciplina[] };

/** Horários dos blocos do SIGAA por turno (manhã, tarde, noite). Espelha o repositório web. */
const SLOTS = {
  M: [
    ["07:00", "08:00"],
    ["08:00", "09:00"],
    ["09:00", "10:00"],
    ["10:00", "11:00"],
    ["11:00", "12:00"],
    ["12:00", "13:00"],
  ],
  T: [
    ["13:00", "14:00"],
    ["14:00", "15:00"],
    ["15:00", "16:00"],
    ["16:00", "17:00"],
    ["17:00", "18:00"],
    ["18:00", "19:00"],
  ],
  N: [
    ["19:00", "19:50"],
    ["19:50", "20:40"],
    ["20:40", "21:30"],
    ["21:30", "22:20"],
  ],
} as const;

export const DAY_NAMES: Record<number, string> = {
  1: "Domingo",
  2: "Segunda",
  3: "Terça",
  4: "Quarta",
  5: "Quinta",
  6: "Sexta",
  7: "Sábado",
};

const TOKEN = /(\d+)([MTN])(\d+)/g;

/**
 * Converte um código de horário do SIGAA (ex.: `35T23 6M12`) em aulas por dia,
 * juntando blocos consecutivos (`T2` + `T3` → 14:00–16:00).
 */
export function parseHorario(horario: string | null | undefined): Aula[] {
  if (!horario) {
    return [];
  }
  const blocks = new Map<string, { day: number; start: string; end: string }>();
  for (const [, days, period, slots] of horario.toUpperCase().matchAll(TOKEN)) {
    const table = SLOTS[period as keyof typeof SLOTS];
    for (const dayChar of days ?? "") {
      for (const slotChar of slots ?? "") {
        const slot = table[Number(slotChar) - 1];
        if (slot) {
          const day = Number(dayChar);
          blocks.set(`${day}-${slot[0]}`, { day, start: slot[0], end: slot[1] });
        }
      }
    }
  }

  const sorted = [...blocks.values()].sort(
    (a, b) => a.day - b.day || a.start.localeCompare(b.start)
  );
  const merged: Aula[] = [];
  for (const block of sorted) {
    const last = merged[merged.length - 1];
    if (last && last.day === block.day && last.end === block.start) {
      last.end = block.end;
    } else {
      merged.push({ ...block });
    }
  }
  return merged;
}

function toAulas(disciplinas: DisciplinaSemestre[]): AulaDaDisciplina[] {
  return disciplinas.flatMap(disciplina =>
    parseHorario(disciplina.horario).map(aula => ({ ...aula, disciplina }))
  );
}

/** Grade semanal: um item por dia que tem aula, em ordem de segunda a domingo. */
export function buildWeeklySchedule(disciplinas: DisciplinaSemestre[]): DiaDaGrade[] {
  const byDay = new Map<number, AulaDaDisciplina[]>();
  for (const aula of toAulas(disciplinas)) {
    byDay.set(aula.day, [...(byDay.get(aula.day) ?? []), aula]);
  }
  // SIGAA conta o domingo como 1; na grade ele vai para o fim da semana.
  const weekOrder = (day: number) => (day === 1 ? 8 : day);
  return [...byDay.entries()]
    .sort(([a], [b]) => weekOrder(a) - weekOrder(b))
    .map(([day, aulas]) => ({
      day,
      label: DAY_NAMES[day] ?? `Dia ${day}`,
      aulas: aulas.sort((a, b) => a.start.localeCompare(b.start)),
    }));
}

const toMinutes = (time: string) => {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
};

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

/**
 * Próxima aula a partir de `now`: a que está em andamento ou a que começa primeiro,
 * dando a volta na semana. Retorna `null` se nenhuma disciplina tem horário.
 */
export function getProximaAula(
  disciplinas: DisciplinaSemestre[],
  now: Date = new Date()
): ProximaAula | null {
  const sigaaDay = now.getDay() + 1;
  const nowMinutes = (sigaaDay - 1) * MINUTES_PER_DAY + now.getHours() * 60 + now.getMinutes();

  let best: { aula: AulaDaDisciplina; wait: number; emAndamento: boolean } | null = null;
  for (const aula of toAulas(disciplinas)) {
    const start = (aula.day - 1) * MINUTES_PER_DAY + toMinutes(aula.start);
    const end = (aula.day - 1) * MINUTES_PER_DAY + toMinutes(aula.end);
    const emAndamento = start <= nowMinutes && nowMinutes < end;
    const wait = emAndamento ? 0 : (start - nowMinutes + MINUTES_PER_WEEK) % MINUTES_PER_WEEK;
    if (!best || wait < best.wait) {
      best = { aula, wait, emAndamento };
    }
  }
  return best ? { ...best.aula, emAndamento: best.emAndamento } : null;
}
