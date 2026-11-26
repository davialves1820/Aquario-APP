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
  /** Todos os cursos com grade no Aquário (público; usado no seletor da grade). */
  CURSOS: "/cursos",
  // Autoexclusão de conta (docs/api/excluir-conta.md).
  USUARIO_ME: "/usuarios/me",
  UPLOAD_FOTO: "/upload/photo",
  USUARIO_FOTO_ME: "/usuarios/me/photo",
  USUARIO_VINCULOS_ME: "/usuarios/me/membros",
  USUARIO_VINCULO_ME: (id: string) => `/usuarios/me/membros/${encodeURIComponent(id)}`,
  USUARIO_BY_SLUG: (slug: string) => `/usuarios/slug/${encodeURIComponent(slug)}`,
  USUARIO_VINCULOS: (id: string) => `/usuarios/${encodeURIComponent(id)}/membros`,
  CALENDARIO_ACADEMICO: "/calendario-academico",
  CALENDARIO_ACADEMICO_SEMESTRE: (id: string) => `/calendario-academico/${id}`,
  GRADE_CURRICULAR: (cursoId: string) => `/curriculos/grade?cursoId=${encodeURIComponent(cursoId)}`,
  ENTIDADES: "/entidades",
  ENTIDADE_BY_SLUG: (slug: string) => `/entidades/slug/${encodeURIComponent(slug)}`,
  PROJETOS: (params: { entidadeId: string; limit: number }) =>
    `/projetos?entidadeId=${encodeURIComponent(params.entidadeId)}&limit=${params.limit}`,
  /** Catálogo de projetos publicados, paginado (`limit` ≤ 100). */
  PROJETOS_CATALOGO: (params: {
    page: number;
    limit: number;
    orderBy: string;
    order: "asc" | "desc";
    search?: string;
    tipoEntidade?: string;
  }) => {
    const query = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
      orderBy: params.orderBy,
      order: params.order,
    });
    if (params.search) {
      query.set("search", params.search);
    }
    if (params.tipoEntidade) {
      query.set("tipoEntidade", params.tipoEntidade);
    }
    return `/projetos?${query.toString()}`;
  },
  PROJETO: (slug: string) => `/projetos/${encodeURIComponent(slug)}`,
  PROJETOS_CRIAR: "/projetos",
  PROJETO_AUTORES: (slug: string) => `/projetos/${encodeURIComponent(slug)}/autores`,
  UPLOAD_CAPA_PROJETO: "/upload/projeto-image",
  REMOVER_CAPA_PROJETO: (url: string) => `/upload/projeto-image?url=${encodeURIComponent(url)}`,
  /** Busca de pessoas (exige login), usada para escolher coautores. */
  USUARIOS_BUSCA: (query: string, limit: number) =>
    `/usuarios?search=${encodeURIComponent(query)}&limit=${limit}`,
  GUIAS: "/guias",
  VAGAS: "/vagas",
  VAGA: (id: string) => `/vagas/${encodeURIComponent(id)}`,
  SEARCH_QUERY: (query: string, limit: number) =>
    `/search?q=${encodeURIComponent(query)}&limit=${limit}`,
  USUARIO_DISCIPLINAS_ME: "/usuarios/me/disciplinas",
  PLANEJADOR_CURSOS: "/planejador/ofertas",
  PLANEJADOR_OFERTAS: (cursoId: string, semestre: string) =>
    `/planejador/ofertas?curso=${encodeURIComponent(cursoId)}&semestre=${encodeURIComponent(semestre)}`,
  GRADE_DO_CURRICULO: (cursoId: string, codigo: string | null) => {
    const query = new URLSearchParams({ cursoId });
    if (codigo) {
      query.set("codigo", codigo);
    }
    return `/curriculos/grade?${query.toString()}`;
  },
  DISCIPLINAS_SEARCH: (query: string) => `/disciplinas/search?q=${encodeURIComponent(query)}`,
  USUARIO_DISCIPLINAS_MARCAR: "/usuarios/me/disciplinas/marcar",
  /** `semestreId` pode ser um UUID ou `"ativo"`. */
  USUARIO_SEMESTRE_DISCIPLINAS: (semestreId: string) =>
    `/usuarios/me/semestres/${semestreId}/disciplinas`,
  USUARIO_ACADEMICO_ME: "/usuarios/me/academico",
  /** Sem token: rota de registro (`PUT`); com token: leitura e remoção. */
  PUSH_DISPOSITIVOS: (token?: string) =>
    token
      ? `/usuarios/me/push-dispositivos?token=${encodeURIComponent(token)}`
      : "/usuarios/me/push-dispositivos",
} as const;
