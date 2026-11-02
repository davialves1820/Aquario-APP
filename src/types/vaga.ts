import type { TipoEntidade } from "@/types/entidade";

export type TipoVaga = "ESTAGIO" | "TRAINEE" | "VOLUNTARIO" | "PESQUISA" | "CLT" | "PJ" | "OUTRO";

/** Item de `GET /vagas` (só vagas ativas) e de `GET /vagas/[id]`. */
export type Vaga = {
  id: string;
  titulo: string;
  descricao: string;
  tipoVaga: TipoVaga;
  areas: string[];
  criadoEm: string;
  /** Depois desta data a vaga sai do mural. */
  dataFinalizacao: string;
  linkInscricao: string | null;
  salario?: string;
  sobreEmpresa?: string;
  responsabilidades: string[];
  requisitos: string[];
  informacoesAdicionais?: string;
  etapasProcesso: string[];
  entidade: {
    id: string;
    nome: string;
    slug?: string;
    tipo: TipoEntidade;
    urlFoto?: string;
  };
  publicador: { nome: string; urlFotoPerfil?: string };
  /** Só no detalhe: o link pode apontar para uma vaga já encerrada. */
  expirada?: boolean;
};
