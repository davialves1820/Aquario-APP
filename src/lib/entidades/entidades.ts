import type { Entidade, Membro, TipoEntidade } from "@/types/entidade";

/** Mesmos rótulos da página de entidade no site. */
export const TIPO_LABEL: Record<TipoEntidade, string> = {
  LABORATORIO: "Laboratório",
  GRUPO: "Grupo",
  LIGA_ACADEMICA: "Liga Acadêmica",
  EMPRESA: "Empresa",
  EMPRESA_JUNIOR: "Empresa Júnior",
  CENTRO_ACADEMICO: "Centro Acadêmico",
  ATLETICA: "Atlética",
  OUTRO: "Entidade",
};

const TIPO_ORDEM = Object.keys(TIPO_LABEL) as TipoEntidade[];

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Tipos que aparecem na lista, na ordem dos rótulos (para os filtros). */
export function tiposPresentes(entidades: readonly Entidade[]): TipoEntidade[] {
  const presentes = new Set(entidades.map(item => item.tipo));
  return TIPO_ORDEM.filter(tipo => presentes.has(tipo));
}

/** Busca por nome, subtítulo ou slug (sem acento) e filtro por tipo; ordena por nome. */
export function filterEntidades(
  entidades: readonly Entidade[],
  busca: string,
  tipo: TipoEntidade | null
): Entidade[] {
  const termo = semAcento(busca.trim());
  return entidades
    .filter(item => !tipo || item.tipo === tipo)
    .filter(
      item =>
        !termo ||
        [item.nome, item.subtitle ?? "", item.slug].some(campo => semAcento(campo).includes(termo))
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/**
 * Separa membros atuais (sem `endedAt` ou com fim no futuro) de antigos.
 * Uma pessoa com vários vínculos aparece uma vez: como atual se algum vínculo estiver ativo.
 */
export function splitMembros(membros: readonly Membro[], now = new Date()) {
  const ativo = (membro: Membro) => !membro.endedAt || new Date(membro.endedAt) > now;
  const porUsuario = new Map<string, Membro>();
  for (const membro of membros) {
    const atual = porUsuario.get(membro.usuario.id);
    if (!atual || (ativo(membro) && !ativo(atual))) {
      porUsuario.set(membro.usuario.id, membro);
    }
  }
  const byNome = (a: Membro, b: Membro) => a.usuario.nome.localeCompare(b.usuario.nome, "pt-BR");
  const todos = [...porUsuario.values()];
  return {
    atuais: todos.filter(ativo).sort(byNome),
    antigos: todos.filter(membro => !ativo(membro)).sort(byNome),
  };
}

export type LinkEntidade = { label: string; url: string };

/** Só abre esquemas seguros: dados vêm da API, mas `Linking.openURL` aceita qualquer esquema. */
export function safeUrl(url: string | null | undefined): string | null {
  const value = url?.trim();
  if (!value) {
    return null;
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  return /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(value) ? `https://${value}` : null;
}

export function getLinks(entidade: Entidade): LinkEntidade[] {
  const links: (LinkEntidade | null)[] = [
    entidade.website ? { label: "Site", url: entidade.website } : null,
    entidade.instagram ? { label: "Instagram", url: entidade.instagram } : null,
    entidade.linkedin ? { label: "LinkedIn", url: entidade.linkedin } : null,
  ];
  const web = links.flatMap(link => {
    const url = link && safeUrl(link.url);
    return link && url ? [{ label: link.label, url }] : [];
  });
  const email = entidade.contato?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? [...web, { label: "E-mail", url: `mailto:${email}` }]
    : web;
}
