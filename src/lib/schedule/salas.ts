import { parseHorario } from "@/lib/schedule/horario";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";
import type { SaciTurma } from "@/types/saci";

const normalize = (code: string) =>
  code.normalize("NFKC").toUpperCase().replace(/\s+/gu, " ").trim();

/** Chave comparável do horário (dia + intervalo), para saber se duas turmas se encontram nos mesmos horários. */
const scheduleKey = (horario: string | null | undefined) =>
  parseHorario(horario)
    .map(aula => `${aula.day}@${aula.start}-${aula.end}`)
    .join(",");

/** O código do SACI pode juntar disciplinas equivalentes, ex.: `CI001/CI002`. */
const matchesCode = (saciCode: string, disciplinaCode: string) =>
  saciCode.split("/").some(part => normalize(part) === normalize(disciplinaCode));

/**
 * Sala da disciplina na oferta do SACI, ou `null` se não houver uma resposta segura.
 * Segue a regra do site: o id salvo (`codigoPaas`) vale se bater com a turma; se o id mudou
 * numa nova oferta, só se recupera quando a turma tem um único candidato.
 * Turmas com horário diferente do salvo são descartadas, pois a oferta pode ser de outro semestre.
 */
export function resolveSala(disciplina: DisciplinaSemestre, turmas: SaciTurma[]): string | null {
  const turma = disciplina.turma?.trim();
  const expected = scheduleKey(disciplina.horario);
  const options = turmas.filter(
    item =>
      matchesCode(item.codigo, disciplina.disciplinaCodigo) &&
      (!expected || scheduleKey(item.horario) === expected) &&
      (!turma || item.turma.trim() === turma)
  );

  const exact = options.find(item => item.id === disciplina.codigoPaas);
  const chosen = exact ?? (options.length === 1 ? options[0] : undefined);
  const sala = chosen?.sala.trim();
  return chosen && sala ? `${chosen.bloco} ${sala}`.trim() : null;
}

/** Sala por id de `DisciplinaSemestre`; só entram as disciplinas com sala resolvida. */
export function buildSalas(
  disciplinas: DisciplinaSemestre[],
  turmas: SaciTurma[]
): Record<string, string> {
  const salas: Record<string, string> = {};
  for (const disciplina of disciplinas) {
    const sala = resolveSala(disciplina, turmas);
    if (sala) {
      salas[disciplina.id] = sala;
    }
  }
  return salas;
}
