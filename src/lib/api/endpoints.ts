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
  // Autoexclusão de conta: endpoint proposto ao backend (docs/api/excluir-conta.md).
  USUARIO_ME: "/usuarios/me",
  CALENDARIO_ACADEMICO: "/calendario-academico",
  CURRICULOS: "/curriculos",
  ENTIDADES: "/entidades",
  GUIAS: "/guias",
  VAGAS: "/vagas",
  SEARCH: "/search",
  USUARIO_DISCIPLINAS_ME: "/usuarios/me/disciplinas",
  /** `semestreId` pode ser um UUID ou `"ativo"`. */
  USUARIO_SEMESTRE_DISCIPLINAS: (semestreId: string) =>
    `/usuarios/me/semestres/${semestreId}/disciplinas`,
  USUARIO_ACADEMICO_ME: "/usuarios/me/academico",
} as const;
