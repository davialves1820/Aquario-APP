/** Resposta de `GET /search?q=&limit=` (só as categorias que o app abre). */
export type SearchResponse = {
  query: string;
  results: {
    paginas: { id: string; titulo: string; descricao: string; url: string }[];
    entidades: {
      id: string;
      nome: string;
      slug: string | null;
      tipo: string;
      imagePath: string | null;
    }[];
    vagas: { id: string; titulo: string; tipoVaga: string }[];
    projetos: { id: string; titulo: string; slug: string; subtitulo: string | null }[];
    disciplinas: { id: string; codigo: string; nome: string }[];
  };
};
