import type { TipoEntidade } from "@/types/entidade";

/** Autor de projeto: uma pessoa ou uma entidade. */
export type AutorProjeto = {
  id: string;
  autorPrincipal: boolean;
  usuario: { id: string; nome: string; slug: string | null; urlFotoPerfil: string | null } | null;
  entidade: {
    id: string;
    nome: string;
    slug: string;
    tipo: TipoEntidade;
    urlFoto: string | null;
  } | null;
};

export type StatusProjeto = "RASCUNHO" | "PUBLICADO" | "ARQUIVADO";

/** Projeto de `GET /projetos` e `GET /projetos/[slug]` (mesmo formato). */
export type Projeto = {
  id: string;
  titulo: string;
  slug: string;
  subtitulo: string | null;
  /** Texto do projeto em Markdown simples. */
  textContent: string | null;
  urlImagem: string | null;
  tags: string[];
  dataInicio: string | null;
  dataFim: string | null;
  urlRepositorio: string | null;
  urlDemo: string | null;
  urlOutro: string | null;
  publicadoEm: string | null;
  /** Rascunhos e arquivados só aparecem para quem pode editar. */
  status?: StatusProjeto;
  autores: AutorProjeto[];
};

export type ProjetosPage = {
  projetos: Projeto[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};
