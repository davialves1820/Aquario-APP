import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Entidade, EntidadeDetalhe } from "@/types/entidade";
import type { Projeto, ProjetosPage } from "@/types/projeto";

/** Máximo aceito por `GET /projetos` (`limit` ≤ 100). */
const PROJETOS_POR_ENTIDADE = 100;

export const entidadesService = {
  list: (): Promise<Entidade[]> => api.get<Entidade[]>(ENDPOINTS.ENTIDADES, { auth: false }),

  bySlug: (slug: string): Promise<EntidadeDetalhe> =>
    api.get<EntidadeDetalhe>(ENDPOINTS.ENTIDADE_BY_SLUG(slug), { auth: false }),

  /** Projetos publicados em que a entidade é autora. */
  projetos: async (entidadeId: string): Promise<Projeto[]> => {
    const page = await api.get<ProjetosPage>(
      ENDPOINTS.PROJETOS({ entidadeId, limit: PROJETOS_POR_ENTIDADE }),
      { auth: false }
    );
    return page.projetos;
  },

  /** Com o token, para que autores também vejam rascunhos e arquivados (a API devolve 404 aos demais). */
  projeto: (slug: string): Promise<Projeto> => api.get<Projeto>(ENDPOINTS.PROJETO(slug)),
};
