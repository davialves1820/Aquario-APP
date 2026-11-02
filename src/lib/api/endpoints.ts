/**
 * Rotas da API do Aquário (relativas a `env.apiUrl`).
 * Espelham `src/lib/shared/config/constants.ts` do repositório web.
 */
export const ENDPOINTS = {
  HEALTH: "/health",
  LOGIN: "/auth/login",
  REFRESH: "/auth/refresh",
  ME: "/auth/me",
  REGISTER: "/auth/register",
  FORGOT_PASSWORD: "/auth/esqueci-senha",
  RESEND_VERIFICATION: "/auth/solicitar-reenvio-verificacao",
  CENTROS: "/centros",
  CURSOS_DO_CENTRO: (centroId: string) => `/centros/${centroId}/cursos`,
  // Exclusão de conta. Hoje o backend bloqueia a autoexclusão nesta rota (docs/api/excluir-conta.md).
  USUARIO: (id: string) => `/usuarios/${id}`,
  CALENDARIO_ACADEMICO: "/calendario-academico",
  CALENDARIO_ACADEMICO_SEMESTRE: (id: string) => `/calendario-academico/${id}`,
  GRADE_CURRICULAR: (cursoId: string) => `/curriculos/grade?cursoId=${encodeURIComponent(cursoId)}`,
  ENTIDADES: "/entidades",
  GUIAS: "/guias",
  VAGAS: "/vagas",
  SEARCH: "/search",
  USUARIO_DISCIPLINAS_ME: "/usuarios/me/disciplinas",
  USUARIO_DISCIPLINAS_MARCAR: "/usuarios/me/disciplinas/marcar",
  /** `semestreId` pode ser um UUID ou `"ativo"`. */
  USUARIO_SEMESTRE_DISCIPLINAS: (semestreId: string) =>
    `/usuarios/me/semestres/${semestreId}/disciplinas`,
  USUARIO_ACADEMICO_ME: "/usuarios/me/academico",
} as const;
