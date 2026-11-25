import type { Vinculo } from "@/types/usuario";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** `03/2025` → `2025-03-01` (início do mês); `null` se o texto não for um mês válido. */
export function parseMesAno(texto: string): string | null {
  const match = /^(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!match) {
    return null;
  }
  const mes = Number(match[1]);
  const ano = Number(match[2]);
  if (mes < 1 || mes > 12 || ano < 1950 || ano > 2100) {
    return null;
  }
  return `${ano}-${String(mes).padStart(2, "0")}-01`;
}

/** Data ISO → "mar 2025" (pelo calendário UTC, como o backend grava). */
export function formatarMesAno(iso: string): string {
  const data = new Date(iso);
  return `${MESES[data.getUTCMonth()]} ${data.getUTCFullYear()}`;
}

/** Período do vínculo, ex.: "mar 2025 – atual" ou "mar 2024 – dez 2025". */
export function periodoVinculo(vinculo: Pick<Vinculo, "startedAt" | "endedAt">): string {
  const fim = vinculo.endedAt ? formatarMesAno(vinculo.endedAt) : "atual";
  return `${formatarMesAno(vinculo.startedAt)} – ${fim}`;
}

export function vinculoAtual(vinculo: Pick<Vinculo, "endedAt">, agora = new Date()): boolean {
  return vinculo.endedAt === null || new Date(vinculo.endedAt) > agora;
}

/** Separa vínculos atuais e anteriores, os mais recentes primeiro. */
export function separarVinculos(vinculos: Vinculo[], agora = new Date()) {
  const recentes = [...vinculos].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return {
    atuais: recentes.filter(vinculo => vinculoAtual(vinculo, agora)),
    anteriores: recentes.filter(vinculo => !vinculoAtual(vinculo, agora)),
  };
}

/** Rótulo do papel/cargo, ex.: "Diretor de Projetos" ou "Membro". */
export function rotuloVinculo(vinculo: Pick<Vinculo, "papel" | "cargo">): string {
  return vinculo.cargo?.nome ?? (vinculo.papel === "ADMIN" ? "Administração" : "Membro");
}
