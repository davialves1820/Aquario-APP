import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { SemestreDisciplinas } from "@/types/minhas-disciplinas";

export const minhasDisciplinasService = {
  /** Disciplinas (com turma, docente e horário) do semestre letivo ativo. */
  doSemestreAtivo: (): Promise<SemestreDisciplinas> =>
    api.get<SemestreDisciplinas>(ENDPOINTS.USUARIO_SEMESTRE_DISCIPLINAS("ativo")),
};
