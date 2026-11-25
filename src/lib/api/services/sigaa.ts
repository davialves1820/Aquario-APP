import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { DadosAcademicosResponse } from "@/types/sigaa";

/** Cabeçalho que pede ao backend os prazos das turmas junto com o snapshot. */
const SIGAA_DEADLINES_HEADER = "X-Aquario-Sigaa-Deadlines";

export const sigaaService = {
  /**
   * Dados já sincronizados do SIGAA (somente leitura). Conectar, sincronizar e desconectar
   * exigem reautenticação e ficam no site: o app nunca recebe a senha do SIGAA.
   */
  dadosAcademicos: (): Promise<DadosAcademicosResponse> =>
    api.get<DadosAcademicosResponse>(ENDPOINTS.USUARIO_ACADEMICO_ME, {
      headers: { [SIGAA_DEADLINES_HEADER]: "1" },
    }),
};
