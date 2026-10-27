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
