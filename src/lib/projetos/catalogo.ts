import type { Projeto } from "@/types/projeto";

/** Ordenações do catálogo, as mesmas da página `/projetos` do site. */
export const ORDENS = [
  { value: "recentes", label: "Mais recentes", orderBy: "dataInicio", order: "desc" },
  { value: "antigos", label: "Mais antigos", orderBy: "dataInicio", order: "asc" },
  { value: "titulo-az", label: "Título (A–Z)", orderBy: "titulo", order: "asc" },
  { value: "titulo-za", label: "Título (Z–A)", orderBy: "titulo", order: "desc" },
  { value: "mais-autores", label: "Mais autores", orderBy: "autoresCount", order: "desc" },
  { value: "menos-autores", label: "Menos autores", orderBy: "autoresCount", order: "asc" },
] as const;

export type OrdemProjetos = (typeof ORDENS)[number]["value"];

/** Filtros por tipo do autor principal, os mesmos do site. */
export const FILTROS = [
  { value: "pessoais", label: "Pessoais", tipoEntidade: "PESSOAL" },
  { value: "laboratorios", label: "Laboratórios", tipoEntidade: "LABORATORIO" },
  { value: "grupos", label: "Grupos", tipoEntidade: "GRUPO" },
  { value: "ligas", label: "Ligas", tipoEntidade: "LIGA_ACADEMICA" },
] as const;

export type FiltroProjetos = (typeof FILTROS)[number]["value"];

export function ordemPorValor(value: OrdemProjetos) {
  return ORDENS.find(ordem => ordem.value === value) ?? ORDENS[0];
}

export function tipoDoFiltro(value: FiltroProjetos | null): string | undefined {
  return FILTROS.find(filtro => filtro.value === value)?.tipoEntidade;
}

/** Nome de quem assina o projeto: o autor principal (pessoa ou entidade), senão o primeiro. */
export function autorPrincipal(projeto: Pick<Projeto, "autores">): string | null {
  const autor = projeto.autores.find(item => item.autorPrincipal) ?? projeto.autores[0];
  return autor?.entidade?.nome ?? autor?.usuario?.nome ?? null;
}
