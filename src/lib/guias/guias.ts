import rawData from "@/content/guias.json";
import type { Guia, GuiasData, Secao, SubSecao } from "@/types/guia";

/** Guias empacotados no app: abrem sem internet. */
export const guiasData = rawData as GuiasData;

/** Mesmo slug do site (sem acento, minúsculo, hífens). */
export function toSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type Pagina = {
  guia: Guia;
  secao: Secao;
  subsecao: SubSecao | null;
  titulo: string;
  conteudo: string | null;
  /** Caminho usado em `/guias/[...partes]`, igual à URL do site. */
  partes: string[];
};

/** Todas as páginas em ordem de leitura: seção e, logo depois, suas subseções. */
export function paginasDoGuia(guia: Guia): Pagina[] {
  return guia.secoes.flatMap(secao => [
    {
      guia,
      secao,
      subsecao: null,
      titulo: secao.titulo,
      conteudo: secao.conteudo,
      partes: [guia.slug, secao.slug],
    },
    ...secao.subsecoes.map(subsecao => ({
      guia,
      secao,
      subsecao,
      titulo: subsecao.titulo,
      conteudo: subsecao.conteudo,
      partes: [guia.slug, secao.slug, subsecao.slug],
    })),
  ]);
}

export function findGuia(slug: string, data: GuiasData = guiasData): Guia | null {
  return data.guias.find(guia => guia.slug === slug) ?? null;
}

/** Página por `[guia, seção]` ou `[guia, seção, subseção]`; `null` se o link estiver quebrado. */
export function findPagina(partes: readonly string[], data: GuiasData = guiasData): Pagina | null {
  const [guiaSlug = "", secaoSlug, subSlug] = partes;
  const guia = findGuia(guiaSlug, data);
  if (!guia || !secaoSlug || partes.length > 3) {
    return null;
  }
  return (
    paginasDoGuia(guia).find(
      pagina => pagina.secao.slug === secaoSlug && (pagina.subsecao?.slug ?? undefined) === subSlug
    ) ?? null
  );
}

/** Página anterior e seguinte no mesmo guia, para ler em sequência. */
export function vizinhas(pagina: Pagina): { anterior: Pagina | null; proxima: Pagina | null } {
  const paginas = paginasDoGuia(pagina.guia);
  const index = paginas.findIndex(item => item.partes.join("/") === pagina.partes.join("/"));
  return { anterior: paginas[index - 1] ?? null, proxima: paginas[index + 1] ?? null };
}

/** Guia do curso do usuário: o site usa o nome do curso como pasta (`Ciência da Computação`). */
export function guiaDoCurso(cursoNome: string | undefined, data: GuiasData = guiasData) {
  return cursoNome ? findGuia(toSlug(cursoNome), data) : null;
}
