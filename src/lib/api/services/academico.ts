import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Centro, Curso } from "@/types/academico";

export const academicoService = {
  centros: (): Promise<Centro[]> => api.get<Centro[]>(ENDPOINTS.CENTROS, { auth: false }),
  cursos: (centroId: string): Promise<Curso[]> =>
    api.get<Curso[]>(ENDPOINTS.CURSOS_DO_CENTRO(centroId), { auth: false }),
  todosCursos: (): Promise<Curso[]> => api.get<Curso[]>(ENDPOINTS.CURSOS, { auth: false }),
};
