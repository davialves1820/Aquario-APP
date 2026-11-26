import type { PlannerGoal, PlannerOffer } from "@/lib/planejador/planner/types";

export function makeGoal(overrides: Partial<PlannerGoal> = {}): PlannerGoal {
  return {
    code: "CI001",
    name: "Cálculo I",
    priority: "optional",
    curricularRequired: true,
    period: 1,
    equivalents: [],
    workload: 60,
    prerequisite: null,
    corequisite: null,
    requirementsKnown: true,
    completed: false,
    unlocks: 0,
    ...overrides,
  };
}

export function makeOffer(overrides: Partial<PlannerOffer> = {}): PlannerOffer {
  const code = overrides.code ?? "CI001";
  const section = overrides.section ?? "01";
  return {
    id: `sigaa:2026.2:${code}:${section}`,
    code,
    name: "CÁLCULO I",
    section,
    semester: "2026.2",
    schedule: "24M12",
    teacher: "Ana Souza",
    location: null,
    coordinates: null,
    source: "SIGAA",
    reservations: { "1626669": 10 },
    totalSeats: null,
    availableSeats: null,
    demand: null,
    observedAt: "2026-11-26T12:00:00.000Z",
    sourceUrl: null,
    ...overrides,
  };
}
