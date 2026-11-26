/** Chaves centralizadas do React Query, para invalidação consistente entre módulos. */
export const queryKeys = {
  me: ["auth", "me"] as const,
  centros: ["centros"] as const,
  cursos: (centroId: string) => ["centros", centroId, "cursos"] as const,
  calendarioAcademico: ["calendario-academico"] as const,
  calendarioSemestre: (id: string) => ["calendario-academico", id] as const,
  /** Lembretes agendados no aparelho (fonte: notificações locais, não a API). */
  lembretes: ["lembretes"] as const,
  entidades: ["entidades"] as const,
  entidade: (slug: string) => ["entidades", slug] as const,
  entidadeProjetos: (entidadeId: string) => ["entidades", entidadeId, "projetos"] as const,
  projeto: (slug: string) => ["projetos", slug] as const,
  buscaUsuarios: (termo: string) => ["usuarios-busca", termo] as const,
  projetosCatalogo: (filtros: { busca: string; filtro: string | null; ordem: string }) =>
    ["projetos", "catalogo", filtros] as const,
  guias: ["guias"] as const,
  vagas: ["vagas"] as const,
  vaga: (id: string) => ["vagas", id] as const,
  search: (query: string) => ["search", query] as const,
  saciAlocacao: (centroSigla: string) => ["saci", "alocacao", centroSigla] as const,
  minhasDisciplinas: ["usuarios", "me", "disciplinas"] as const,
  planejadorCursos: ["planejador", "cursos"] as const,
  planejadorOfertas: (cursoId: string, semestre: string) =>
    ["planejador", "ofertas", cursoId, semestre] as const,
  planejadorGrade: (cursoId: string, codigo: string | null) =>
    ["planejador", "grade", cursoId, codigo] as const,
  planejadorConcluidas: ["planejador", "concluidas"] as const,
  buscaDisciplinas: (query: string) => ["disciplinas", "busca", query] as const,
  gradeCurricular: (cursoId: string) => ["curriculos", "grade", cursoId] as const,
  /** Fica sob a raiz `curriculos` para ser persistido junto com as grades (seletor offline). */
  cursosComGrade: ["curriculos", "cursos"] as const,
  disciplinasConcluidas: ["usuarios", "me", "disciplinas-concluidas"] as const,
  sigaaCurriculo: ["usuarios", "me", "academico"] as const,
  /** Snapshot completo do SIGAA (notas, CRA). Raiz `sigaa` não é persistida no disco. */
  sigaaDados: ["sigaa", "dados"] as const,
  pushPreferencias: ["usuarios", "me", "push"] as const,
  /** Último perfil conhecido, guardado no disco para a sala aparecer offline. */
  perfil: ["usuarios", "me", "perfil"] as const,
  meusVinculos: ["usuarios", "me", "membros"] as const,
  usuarioPublico: (slug: string) => ["perfis", slug] as const,
  vinculosDoUsuario: (id: string) => ["perfis", id, "membros"] as const,
};
