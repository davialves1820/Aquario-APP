import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Vaga } from "@/types/vaga";

export const vagasService = {
  /** Vagas ativas; a API já remove as encerradas e não pagina. */
  list: (): Promise<Vaga[]> => api.get<Vaga[]>(ENDPOINTS.VAGAS, { auth: false }),

  byId: (id: string): Promise<Vaga> => api.get<Vaga>(ENDPOINTS.VAGA(id), { auth: false }),
};
