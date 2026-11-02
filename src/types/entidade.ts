export type TipoEntidade =
  | "LABORATORIO"
  | "GRUPO"
  | "LIGA_ACADEMICA"
  | "EMPRESA"
  | "EMPRESA_JUNIOR"
  | "CENTRO_ACADEMICO"
  | "ATLETICA"
  | "OUTRO";

/** Item de `GET /entidades`. `urlFoto` pode ser relativa à origem da API. */
export type Entidade = {
  id: string;
  nome: string;
  slug: string;
  subtitle: string | null;
  descricao: string | null;
  tipo: TipoEntidade;
  urlFoto: string | null;
  contato: string | null;
  instagram: string | null;
  linkedin: string | null;
  website: string | null;
  location: string | null;
  foundingDate: string | null;
  centro: { id: string; nome: string; sigla: string } | null;
};

export type Membro = {
  id: string;
  papel: "ADMIN" | "MEMBRO";
  startedAt: string | null;
  /** `null` = membro atual. */
  endedAt: string | null;
  cargo: { id: string; nome: string } | null;
  usuario: {
    id: string;
    nome: string;
    slug: string | null;
    urlFotoPerfil: string | null;
    curso: { id: string; nome: string } | null;
  };
};

/** Resposta de `GET /entidades/slug/[slug]` (o backend já remove e-mail e senha dos membros). */
export type EntidadeDetalhe = Entidade & { membros: Membro[] };
