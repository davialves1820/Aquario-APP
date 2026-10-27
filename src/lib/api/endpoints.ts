/**
 * Rotas da API do Aquário (relativas a `env.apiUrl`).
 * Espelham `src/lib/shared/config/constants.ts` do repositório web.
 */
export const ENDPOINTS = {
  HEALTH: "/health",
  LOGIN: "/auth/login",
  REFRESH: "/auth/refresh",
  ME: "/auth/me",
  CALENDARIO_ACADEMICO: "/calendario-academico",
  CURRICULOS: "/curriculos",
  ENTIDADES: "/entidades",
  GUIAS: "/guias",
  VAGAS: "/vagas",
  SEARCH: "/search",
  USUARIO_DISCIPLINAS_ME: "/usuarios/me/disciplinas",
  USUARIO_ACADEMICO_ME: "/usuarios/me/academico",
} as const;
