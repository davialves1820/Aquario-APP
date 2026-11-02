/**
 * Formato de `src/content/guias.json`, gerado do repositório aquario-guias por `npm run sync:guias`.
 * Mesma hierarquia do site: guia → seção → subseção, com os slugs usados em `/guias/...`.
 */
export type SubSecao = { slug: string; titulo: string; conteudo: string };

export type Secao = {
  slug: string;
  titulo: string;
  /** `null` quando a seção é só uma pasta de subseções. */
  conteudo: string | null;
  subsecoes: SubSecao[];
};

export type Guia = { slug: string; titulo: string; secoes: Secao[] };

export type GuiasData = {
  source: { repository: string; commit: string };
  guias: Guia[];
};
