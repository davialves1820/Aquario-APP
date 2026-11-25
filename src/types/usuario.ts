/** Resposta de `GET /auth/me`. */
export type Usuario = {
  id: string;
  nome: string;
  email: string;
  slug: string | null;
  papelPlataforma: "USER" | "MASTER_ADMIN";
  eVerificado: boolean;
  urlFotoPerfil: string | null;
  centro: { id: string; nome: string; sigla: string };
  curso: { id: string; nome: string };
  permissoes: string[];
};

/** Perfil público de `GET /usuarios/slug/[slug]` (sem e-mail nem permissões). */
export type UsuarioPublico = {
  id: string;
  nome: string;
  slug: string | null;
  eFacade: boolean;
  urlFotoPerfil: string | null;
  centro: { id: string; nome: string; sigla: string };
  curso: { id: string; nome: string };
};

/** Vínculo com entidade de `GET /usuarios/me/membros` e `GET /usuarios/[id]/membros`. */
export type Vinculo = {
  id: string;
  entidade: { id: string; nome: string; slug: string; tipo: string; urlFoto: string | null };
  papel: "ADMIN" | "MEMBRO";
  cargo: { id: string; nome: string } | null;
  startedAt: string;
  /** `null` = vínculo atual. */
  endedAt: string | null;
};
