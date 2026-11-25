import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { ProjetosPage } from "@/types/projeto";

export type CatalogoParams = {
  page: number;
  limit: number;
  orderBy: string;
  order: "asc" | "desc";
  search?: string;
  tipoEntidade?: string;
};

export const projetosService = {
  /** Página do catálogo de projetos publicados (rota pública). */
  catalogo: (params: CatalogoParams): Promise<ProjetosPage> =>
    api.get<ProjetosPage>(ENDPOINTS.PROJETOS_CATALOGO(params), { auth: false }),
};
