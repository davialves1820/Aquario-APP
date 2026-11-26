import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { NovaVagaPayload } from "@/lib/vagas/nova-vaga";
import type { Vaga } from "@/types/vaga";

export const vagasService = {
  /** Vagas ativas; a API já remove as encerradas e não pagina. */
  list: (): Promise<Vaga[]> => api.get<Vaga[]>(ENDPOINTS.VAGAS, { auth: false }),

  byId: (id: string): Promise<Vaga> => api.get<Vaga>(ENDPOINTS.VAGA(id), { auth: false }),

  /** Só administradores da entidade (ou da plataforma); a API recusa os demais com 403. */
  criar: (payload: NovaVagaPayload): Promise<Vaga> => api.post<Vaga>(ENDPOINTS.VAGAS, payload),

  /** Exclusão lógica: a vaga sai do mural. Mesma permissão de `criar`. */
  excluir: (id: string): Promise<void> => api.delete<void>(ENDPOINTS.VAGA(id)),
};
