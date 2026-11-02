import type {
  GradeDisciplina,
  MarcacaoDisciplina,
  SigaaCurriculo,
  SigaaStatus,
  StatusDisciplina,
} from "@/types/curriculo";

export type OrigemStatus = "sigaa" | "manual" | null;

export type StatusInfo = { status: StatusDisciplina; origem: OrigemStatus };

export type PreRequisito = {
  codigo: string;
  /** `null` quando o código não está nesta grade (ex.: disciplina de outro currículo). */
  disciplina: GradeDisciplina | null;
  status: StatusDisciplina;
};

/** Mesma normalização de `normalizeAcademicCode` no repositório web. */
export function normalizeCodigo(codigo: string): string {
  return codigo.normalize("NFKC").toUpperCase().replace(/\s+/gu, " ").trim();
}

/** Mesma normalização de `normalizeCurriculumCode` no web: `492016 - 2016.2` → `492016`. */
export function normalizeCurriculoCodigo(codigo: string): string {
  const normalized = codigo.normalize("NFKC").trim().toUpperCase();
  return normalized.match(/^(\d{1,12})\s*[-–—]\s*20\d{2}\.[1-4]$/)?.[1] ?? normalized;
}

const FROM_SIGAA: Record<SigaaStatus, StatusDisciplina> = {
  completed: "concluida",
  enrolled: "cursando",
  pending: "pendente",
  unknown: "pendente",
};

/**
 * Status de cada disciplina da grade, com a precedência da página web de grades:
 * o SIGAA vence quando o status importado é conhecido; status `unknown` preserva a marcação manual;
 * concluída manual vence cursando manual.
 */
export function buildStatusMap(
  disciplinas: readonly GradeDisciplina[],
  concluidaIds: readonly string[],
  cursandoIds: readonly string[],
  sigaa: SigaaCurriculo | null
): Map<string, StatusInfo> {
  const concluidas = new Set(concluidaIds);
  const cursando = new Set(cursandoIds);
  const sigaaByCodigo = new Map(
    (sigaa?.componentes ?? []).map(item => [normalizeCodigo(item.codigo), item.status])
  );
  const map = new Map<string, StatusInfo>();

  for (const disciplina of disciplinas) {
    const manual: StatusDisciplina | null = concluidas.has(disciplina.disciplinaId)
      ? "concluida"
      : cursando.has(disciplina.disciplinaId)
        ? "cursando"
        : null;
    const importado = sigaaByCodigo.get(normalizeCodigo(disciplina.codigo));

    if (importado && (importado !== "unknown" || !manual)) {
      map.set(disciplina.disciplinaId, { status: FROM_SIGAA[importado], origem: "sigaa" });
    } else if (manual) {
      map.set(disciplina.disciplinaId, { status: manual, origem: "manual" });
    } else {
      map.set(disciplina.disciplinaId, { status: "pendente", origem: null });
    }
  }
  return map;
}

export function indexByCodigo(disciplinas: readonly GradeDisciplina[]) {
  return new Map(disciplinas.map(item => [normalizeCodigo(item.codigo), item]));
}

export function getPreRequisitos(
  disciplina: GradeDisciplina,
  byCodigo: ReadonlyMap<string, GradeDisciplina>,
  statusMap: ReadonlyMap<string, StatusInfo>
): PreRequisito[] {
  return disciplina.preRequisitos.map(codigo => {
    const requerida = byCodigo.get(normalizeCodigo(codigo)) ?? null;
    return {
      codigo,
      disciplina: requerida,
      status: requerida
        ? (statusMap.get(requerida.disciplinaId)?.status ?? "pendente")
        : "pendente",
    };
  });
}

/** Estado exibido: pendente vira disponível ou bloqueada conforme os pré-requisitos. */
export type EstadoDisciplina = "concluida" | "cursando" | "disponivel" | "bloqueada";

/** Pré-requisito fora da grade não conta como atendido. */
export function getEstado(
  disciplina: GradeDisciplina,
  byCodigo: ReadonlyMap<string, GradeDisciplina>,
  statusMap: ReadonlyMap<string, StatusInfo>
): EstadoDisciplina {
  const status = statusMap.get(disciplina.disciplinaId)?.status ?? "pendente";
  if (status !== "pendente") {
    return status;
  }
  const atendidos = getPreRequisitos(disciplina, byCodigo, statusMap).every(
    item => item.status === "concluida"
  );
  return atendidos ? "disponivel" : "bloqueada";
}

export type Marcacao = { disciplinaIds: readonly string[]; status: MarcacaoDisciplina };

/**
 * Aplica marcações ainda não confirmadas pela API (atualização otimista), com a mesma
 * exclusividade do backend: concluída remove cursando e vice-versa; `none` remove as duas.
 */
export function applyMarcacoes(
  concluidaIds: readonly string[],
  cursandoIds: readonly string[],
  marcacoes: readonly Marcacao[]
): { concluidaIds: string[]; cursandoIds: string[] } {
  const concluidas = new Set(concluidaIds);
  const cursando = new Set(cursandoIds);
  for (const { disciplinaIds, status } of marcacoes) {
    for (const id of disciplinaIds) {
      concluidas.delete(id);
      cursando.delete(id);
      if (status === "concluida") {
        concluidas.add(id);
      } else if (status === "cursando") {
        cursando.add(id);
      }
    }
  }
  return { concluidaIds: [...concluidas], cursandoIds: [...cursando] };
}

/** Progresso nas obrigatórias, por quantidade de disciplinas. */
export function getProgresso(
  disciplinas: readonly GradeDisciplina[],
  statusMap: ReadonlyMap<string, StatusInfo>
): { concluidas: number; total: number; percentual: number } {
  const obrigatorias = disciplinas.filter(item => item.natureza === "OBRIGATORIA");
  const concluidas = obrigatorias.filter(
    item => statusMap.get(item.disciplinaId)?.status === "concluida"
  ).length;
  const total = obrigatorias.length;
  return { concluidas, total, percentual: total ? Math.round((concluidas / total) * 100) : 0 };
}

/** Disciplinas desta grade que exigem `disciplina` como pré-requisito. */
export function getDependentes(
  disciplina: GradeDisciplina,
  disciplinas: readonly GradeDisciplina[]
): GradeDisciplina[] {
  const codigo = normalizeCodigo(disciplina.codigo);
  return disciplinas.filter(item =>
    item.preRequisitos.some(requisito => normalizeCodigo(requisito) === codigo)
  );
}

export type PeriodoSection = { periodo: number; title: string; data: GradeDisciplina[] };

export function periodoLabel(periodo: number): string {
  return periodo === 0 ? "Optativas e sem período" : `${periodo}º período`;
}

/** Seções por período (o 0, de optativas, vai por último), em ordem de nome. */
export function groupByPeriodo(disciplinas: readonly GradeDisciplina[]): PeriodoSection[] {
  const byPeriodo = new Map<number, GradeDisciplina[]>();
  for (const disciplina of disciplinas) {
    byPeriodo.set(disciplina.periodo, [...(byPeriodo.get(disciplina.periodo) ?? []), disciplina]);
  }
  return Array.from(byPeriodo.keys())
    .sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : a - b))
    .map(periodo => ({
      periodo,
      title: periodoLabel(periodo),
      data: (byPeriodo.get(periodo) ?? []).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }));
}

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Busca por nome (sem acento) ou código. */
export function filterDisciplinas(
  disciplinas: readonly GradeDisciplina[],
  busca: string
): GradeDisciplina[] {
  const termo = semAcento(busca.trim());
  if (!termo) {
    return [...disciplinas];
  }
  return disciplinas.filter(
    item => semAcento(item.nome).includes(termo) || semAcento(item.codigo).includes(termo)
  );
}
