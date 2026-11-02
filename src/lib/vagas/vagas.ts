import type { TipoEntidade } from "@/types/entidade";
import type { TipoVaga, Vaga } from "@/types/vaga";

export const TIPO_VAGA_LABEL: Record<TipoVaga, string> = {
  ESTAGIO: "Estágio",
  TRAINEE: "Trainee",
  VOLUNTARIO: "Voluntário",
  PESQUISA: "Pesquisa",
  CLT: "CLT",
  PJ: "PJ",
  OUTRO: "Outro",
};

export type CategoriaEntidade = "laboratorios" | "grupos" | "ligas" | "ufpb" | "externo";

/** Mesmas categorias e mapeamento do filtro "Entidades" do site (`ENTIDADE_TIPO_MAP`). */
export const CATEGORIAS: { value: CategoriaEntidade; label: string; tipos: TipoEntidade[] }[] = [
  { value: "laboratorios", label: "Laboratórios", tipos: ["LABORATORIO"] },
  { value: "grupos", label: "Grupos", tipos: ["GRUPO"] },
  { value: "ligas", label: "Ligas", tipos: ["LIGA_ACADEMICA"] },
  { value: "ufpb", label: "UFPB", tipos: ["CENTRO_ACADEMICO", "ATLETICA", "OUTRO"] },
  { value: "externo", label: "Externo", tipos: ["EMPRESA"] },
];

export const SITE_URL = "https://www.aquarioufpb.com";

/** Encerrada pela flag do detalhe ou pela data (o cache pode ter ficado para trás). */
export function isEncerrada(vaga: Pick<Vaga, "dataFinalizacao" | "expirada">, now = new Date()) {
  return vaga.expirada === true || new Date(vaga.dataFinalizacao).getTime() < now.getTime();
}

export type FiltroVagas = { tipo: TipoVaga | null; categoria: CategoriaEntidade | null };

/** Só vagas abertas, filtradas por tipo e categoria da entidade, com o prazo mais próximo primeiro. */
export function filterVagas(vagas: readonly Vaga[], filtro: FiltroVagas, now = new Date()) {
  const tipos = CATEGORIAS.find(item => item.value === filtro.categoria)?.tipos;
  return vagas
    .filter(vaga => !isEncerrada(vaga, now))
    .filter(vaga => !filtro.tipo || vaga.tipoVaga === filtro.tipo)
    .filter(vaga => !tipos || tipos.includes(vaga.entidade.tipo))
    .sort((a, b) => a.dataFinalizacao.localeCompare(b.dataFinalizacao));
}

/** Tipos que aparecem nas vagas, na ordem dos rótulos. */
export function tiposPresentes(vagas: readonly Vaga[]): TipoVaga[] {
  const presentes = new Set(vagas.map(vaga => vaga.tipoVaga));
  return (Object.keys(TIPO_VAGA_LABEL) as TipoVaga[]).filter(tipo => presentes.has(tipo));
}

const DIA_MS = 24 * 60 * 60 * 1000;

function formatData(date: Date): string {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

/** Texto do prazo, em dias de calendário: "Encerra hoje", "Encerra em 3 dias (até 20/11/2026)". */
export function prazoLabel(dataFinalizacao: string, now = new Date()): string {
  const fim = new Date(dataFinalizacao);
  const inicioHoje = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const inicioFim = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate()).getTime();
  const dias = Math.round((inicioFim - inicioHoje) / DIA_MS);
  if (fim.getTime() < now.getTime()) {
    return `Inscrições encerradas em ${formatData(fim)}`;
  }
  if (dias <= 0) {
    return "Encerra hoje";
  }
  if (dias === 1) {
    return "Encerra amanhã";
  }
  return `Encerra em ${dias} dias (até ${formatData(fim)})`;
}

/** Texto para compartilhar: o link do site abre para quem não tem o app. */
export function shareMessage(vaga: Pick<Vaga, "id" | "titulo" | "entidade">): string {
  return `${vaga.titulo} · ${vaga.entidade.nome}\n${SITE_URL}/vagas/${vaga.id}`;
}
