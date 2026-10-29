import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { SemestreComEventos, SemestreLetivo } from "@/types/calendario-academico";

export const calendarioAcademicoService = {
  /** Semestres letivos cadastrados (sem os eventos). */
  listarSemestres: (): Promise<SemestreLetivo[]> =>
    api.get<SemestreLetivo[]>(ENDPOINTS.CALENDARIO_ACADEMICO),

  /** Semestre com a lista de eventos. */
  buscarSemestre: (id: string): Promise<SemestreComEventos> =>
    api.get<SemestreComEventos>(ENDPOINTS.CALENDARIO_ACADEMICO_SEMESTRE(id)),
};
