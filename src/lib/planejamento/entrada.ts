import { checkRequirement, normalizeCode } from "@/lib/planejador/planner/requirements";
import type {
  PlannerGoal,
  PlannerInput,
  PlannerOffer,
  PlannerSettings,
  PlannerSolution,
  TimeWindow,
} from "@/lib/planejador/planner/types";
import type { SalvarDisciplinaInput } from "@/types/minhas-disciplinas";

export type Prioridade = PlannerGoal["priority"];

export const PRIORIDADES: { value: Prioridade; label: string }[] = [
  { value: "required", label: "Obrigatória" },
  { value: "high", label: "Alta" },
  { value: "optional", label: "Opcional" },
  { value: "exclude", label: "Excluir" },
];

/** Semestres que fazem sentido planejar: o atual e o seguinte. */
export function semestresParaPlanejar(proximo: string): string[] {
  const [ano, periodo] = proximo.split(".").map(Number);
  const anterior = periodo === 1 ? `${(ano ?? 0) - 1}.2` : `${ano}.1`;
  return [anterior, proximo];
}

/** Obrigatórias por período primeiro; optativas (período 0 ou sem período) no fim. */
const ordemPeriodo = (goal: PlannerGoal) => (goal.period ? goal.period : 99);

/**
 * Disciplinas que valem a pena priorizar: ainda não concluídas, com turma (dela ou de uma
 * equivalente) na oferta e sem pré-requisito sabidamente pendente. As demais o solver explica em
 * "ficaram de fora".
 */
export function disciplinasComOferta(
  goals: PlannerGoal[],
  offers: PlannerOffer[],
  concluidas: string[] = []
): PlannerGoal[] {
  const codigos = new Set(offers.map(offer => normalizeCode(offer.code)));
  const feitas = new Set(concluidas.map(normalizeCode));
  return goals
    .filter(
      goal =>
        !goal.completed &&
        (codigos.has(goal.code) || goal.equivalents.some(code => codigos.has(code))) &&
        checkRequirement(goal.prerequisite, feitas) !== "unmet"
    )
    .sort((a, b) => ordemPeriodo(a) - ordemPeriodo(b) || a.name.localeCompare(b.name, "pt-BR"));
}

export type EntradaApp = {
  semester: string;
  courseId: string;
  goals: PlannerGoal[];
  prioridades: Record<string, Prioridade>;
  offers: PlannerOffer[];
  janelas: TimeWindow[];
  settings: PlannerSettings;
  completedCodes: string[];
  institutionalWorkload?: { minimum: number | null; maximum: number | null };
};

/** Monta a entrada do solver como o site faz (prioridade padrão "optional", códigos normalizados). */
export function montarEntrada(entrada: EntradaApp): PlannerInput {
  return {
    semester: entrada.semester,
    courseId: entrada.courseId,
    goals: entrada.goals.map(goal => ({
      ...goal,
      code: normalizeCode(goal.code),
      priority: entrada.prioridades[goal.code] ?? "optional",
    })),
    offers: entrada.offers,
    windows: entrada.janelas,
    settings: entrada.settings,
    fixedOfferIds: [],
    excludedOfferIds: [],
    completedCodes: entrada.completedCodes,
    assumedPassedCodes: [],
    institutionalWorkload: entrada.institutionalWorkload,
  };
}

/** Turmas de uma opção no formato de Minhas Disciplinas. */
export function selecoesParaGrade(solucao: PlannerSolution): SalvarDisciplinaInput[] {
  return solucao.selections.map(({ offer }) => ({
    codigoDisciplina: offer.code,
    turma: offer.section,
    docente: offer.teacher || null,
    horario: offer.schedule,
  }));
}

/** Resumo de uma opção, ex.: "5 disciplinas · 300 h · 4 dias · 1h de janela". */
export function resumoSolucao(solucao: PlannerSolution): string {
  const janelas =
    solucao.gapMinutes === 0
      ? "sem janelas"
      : solucao.gapMinutes % 60 === 0
        ? `${solucao.gapMinutes / 60}h de janela`
        : `${solucao.gapMinutes} min de janela`;
  const n = solucao.selections.length;
  return [
    n === 1 ? "1 disciplina" : `${n} disciplinas`,
    `${solucao.workload} h`,
    solucao.days === 1 ? "1 dia" : `${solucao.days} dias`,
    janelas,
  ].join(" · ");
}
