import type { SigaaNota, SigaaPrazo, SigaaTurma } from "@/types/sigaa";

export type NotasDoSemestre = { semestre: string; notas: SigaaNota[] };
export type PrazoDaTurma = SigaaPrazo & { turma: string };

/** CRA no formato brasileiro (`8.4215` → `8,42`); `null` quando o SIGAA não informa. */
export function formatarCra(valor: string | null): string | null {
  if (valor === null || valor.trim() === "") {
    return null;
  }
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero.toFixed(2).replace(".", ",") : null;
}

/** Notas agrupadas por semestre, do mais recente para o mais antigo. */
export function agruparNotas(notas: SigaaNota[]): NotasDoSemestre[] {
  const porSemestre = new Map<string, SigaaNota[]>();
  for (const nota of notas) {
    porSemestre.set(nota.semester, [...(porSemestre.get(nota.semester) ?? []), nota]);
  }
  return [...porSemestre.entries()]
    .sort(([a], [b]) => b.localeCompare(a, "pt-BR", { numeric: true }))
    .map(([semestre, itens]) => ({
      semestre,
      notas: [...itens].sort((a, b) => a.discipline.localeCompare(b.discipline, "pt-BR")),
    }));
}

/** Prazos de todas as turmas, cada um com o nome da turma, na ordem em que o portal mostra. */
export function listarPrazos(turmas: SigaaTurma[]): PrazoDaTurma[] {
  return turmas.flatMap(turma =>
    (turma.deadlines ?? []).map(prazo => ({ ...prazo, turma: turma.name }))
  );
}

/** Data e hora da última sincronização, ex.: "25/11/2026 às 14:05". */
export function formatarSincronizacao(iso: string): string {
  const data = new Date(iso);
  const dia = data.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" });
  const hora = data.toLocaleTimeString("pt-BR", {
    timeZone: "America/Fortaleza",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dia} às ${hora}`;
}
