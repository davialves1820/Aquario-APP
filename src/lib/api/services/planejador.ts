import { api } from "@/lib/api/api-client";
import { isApiError } from "@/lib/api/api-error";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { OfferingResponse, PublicCourse } from "@/lib/planejador/planner/types";
import type { GradeCurricularResponse } from "@/lib/planejador/types/curriculo.types";

export const planejadorService = {
  /** Cursos da consulta pública do SIGAA (ids diferentes dos cursos do Aquário). */
  cursos: async (): Promise<PublicCourse[]> => {
    const { courses } = await api.get<{ courses: PublicCourse[] }>(ENDPOINTS.PLANEJADOR_CURSOS);
    return courses;
  },

  /** Turmas do curso no semestre, lidas da consulta pública do SIGAA pelo backend. */
  ofertas: (cursoId: string, semestre: string): Promise<OfferingResponse> =>
    api.get<OfferingResponse>(ENDPOINTS.PLANEJADOR_OFERTAS(cursoId, semestre)),

  /** Grade do curso (do currículo do SIGAA, quando conhecido); `null` se não houver. */
  grade: async (
    cursoId: string,
    codigo: string | null
  ): Promise<GradeCurricularResponse | null> => {
    try {
      return await api.get<GradeCurricularResponse>(ENDPOINTS.GRADE_DO_CURRICULO(cursoId, codigo), {
        auth: false,
      });
    } catch (error) {
      if (isApiError(error) && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  /** Códigos marcados como concluídos manualmente no Aquário. */
  concluidasManuais: async (): Promise<string[]> => {
    const { disciplinas } = await api.get<{ disciplinas: { code: string }[] }>(
      ENDPOINTS.USUARIO_DISCIPLINAS_ME
    );
    return disciplinas.map(item => item.code);
  },
};
