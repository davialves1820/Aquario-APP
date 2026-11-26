import type { Entidade } from "@/types/entidade";
import type { Usuario, Vinculo } from "@/types/usuario";
import type { TipoVaga } from "@/types/vaga";

/** Mesmas áreas sugeridas no formulário do site (`AREA_OPTIONS` de `app/vagas/novo`). */
export const AREAS_VAGA = [
  "FrontEnd",
  "BackEnd",
  "Dados",
  "Infraestrutura",
  "Design",
  "Pesquisa",
  "Robótica",
  "Otimização e Algoritmos",
] as const;

/** Limites do `createVagaSchema` da API. */
export const LIMITES_VAGA = {
  titulo: 200,
  descricao: 10000,
  link: 2048,
  salario: 100,
  textoLongo: 5000,
  itemLista: 500,
  responsabilidades: 30,
  requisitos: 30,
  etapasProcesso: 20,
} as const;

export type NovaVagaForm = {
  entidadeId: string;
  titulo: string;
  tipoVaga: TipoVaga | "";
  areas: string[];
  linkInscricao: string;
  /** Digitada como DD/MM/AAAA. */
  dataFinalizacao: string;
  descricao: string;
  salario: string;
  sobreEmpresa: string;
  /** Listas digitadas uma por linha. */
  responsabilidades: string;
  requisitos: string;
  etapasProcesso: string;
  informacoesAdicionais: string;
};

export const FORM_VAZIO: NovaVagaForm = {
  entidadeId: "",
  titulo: "",
  tipoVaga: "",
  areas: [],
  linkInscricao: "",
  dataFinalizacao: "",
  descricao: "",
  salario: "",
  sobreEmpresa: "",
  responsabilidades: "",
  requisitos: "",
  etapasProcesso: "",
  informacoesAdicionais: "",
};

/** Corpo de `POST /vagas`. */
export type NovaVagaPayload = {
  entidadeId: string;
  titulo: string;
  descricao: string;
  tipoVaga: TipoVaga;
  areas: string[];
  linkInscricao: string;
  dataFinalizacao: string;
  salario: string | null;
  sobreEmpresa: string | null;
  responsabilidades: string[];
  requisitos: string[];
  etapasProcesso: string[];
  informacoesAdicionais: string | null;
};

export type ErrosVaga = Partial<Record<keyof NovaVagaForm, string>>;

type EntidadeOpcao = { id: string; nome: string };

/**
 * Entidades em nome das quais o usuário pode publicar, com a mesma regra da API
 * (`canManageEntidade`): administrador da plataforma publica por qualquer entidade; os demais,
 * pelas entidades em que têm vínculo atual como ADMIN.
 */
export function entidadesGerenciaveis(
  usuario: Pick<Usuario, "papelPlataforma"> | null,
  vinculos: readonly Vinculo[],
  todas: readonly Pick<Entidade, "id" | "nome">[]
): EntidadeOpcao[] {
  if (!usuario) {
    return [];
  }
  const lista =
    usuario.papelPlataforma === "MASTER_ADMIN"
      ? todas.map(({ id, nome }) => ({ id, nome }))
      : vinculos
          .filter(vinculo => vinculo.papel === "ADMIN" && vinculo.endedAt === null)
          .map(({ entidade }) => ({ id: entidade.id, nome: entidade.nome }));
  const unicas = new Map(lista.map(item => [item.id, item]));
  return [...unicas.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Linhas não vazias, sem espaços nas pontas. */
export function linhas(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map(linha => linha.trim())
    .filter(Boolean);
}

/** `DD/MM/AAAA` → `AAAA-MM-DD`, ou `null` se a data não existe. */
export function parseData(texto: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!match) {
    return null;
  }
  const [, dia = "", mes = "", ano = ""] = match;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  if (
    data.getUTCFullYear() !== Number(ano) ||
    data.getUTCMonth() !== Number(mes) - 1 ||
    data.getUTCDate() !== Number(dia)
  ) {
    return null;
  }
  return `${ano}-${mes}-${dia}`;
}

/** Data de hoje (calendário local) como `AAAA-MM-DD`, como o `todayDateString` do site. */
export function hojeIso(agora: Date = new Date()): string {
  const pad = (valor: number) => String(valor).padStart(2, "0");
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
}

function urlValida(texto: string): boolean {
  try {
    const url = new URL(texto);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function validarLista(
  erros: ErrosVaga,
  campo: "responsabilidades" | "requisitos" | "etapasProcesso",
  rotulo: string
) {
  return (texto: string) => {
    const itens = linhas(texto);
    if (itens.length > LIMITES_VAGA[campo]) {
      erros[campo] = `${rotulo}: no máximo ${LIMITES_VAGA[campo]} itens (um por linha).`;
    } else if (itens.some(item => item.length > LIMITES_VAGA.itemLista)) {
      erros[campo] = `${rotulo}: cada item pode ter até ${LIMITES_VAGA.itemLista} caracteres.`;
    }
  };
}

/** Mesmas regras do formulário do site e do schema da API. Sem erros, devolve `{}`. */
export function validarVaga(form: NovaVagaForm, agora: Date = new Date()): ErrosVaga {
  const erros: ErrosVaga = {};
  const titulo = form.titulo.trim();
  const descricao = form.descricao.trim();
  const link = form.linkInscricao.trim();

  if (!form.entidadeId) {
    erros.entidadeId = "Escolha a entidade que publica a vaga.";
  }
  if (!titulo) {
    erros.titulo = "Informe o título da vaga.";
  } else if (titulo.length > LIMITES_VAGA.titulo) {
    erros.titulo = `O título pode ter até ${LIMITES_VAGA.titulo} caracteres.`;
  }
  if (!form.tipoVaga) {
    erros.tipoVaga = "Escolha o tipo de vaga.";
  }
  if (!link) {
    erros.linkInscricao = "Informe o link para inscrição.";
  } else if (!urlValida(link)) {
    erros.linkInscricao = "Use um link completo, começando com https://.";
  } else if (link.length > LIMITES_VAGA.link) {
    erros.linkInscricao = "Link muito longo.";
  }

  const data = parseData(form.dataFinalizacao);
  if (!form.dataFinalizacao.trim()) {
    erros.dataFinalizacao = "Informe até quando a vaga fica aberta.";
  } else if (!data) {
    erros.dataFinalizacao = "Use o formato DD/MM/AAAA.";
  } else if (data < hojeIso(agora)) {
    erros.dataFinalizacao = "A data de finalização deve ser futura.";
  }

  if (!descricao) {
    erros.descricao = "Descreva a vaga.";
  } else if (descricao.length > LIMITES_VAGA.descricao) {
    erros.descricao = `A descrição pode ter até ${LIMITES_VAGA.descricao} caracteres.`;
  }
  if (form.salario.trim().length > LIMITES_VAGA.salario) {
    erros.salario = `Use até ${LIMITES_VAGA.salario} caracteres.`;
  }
  if (form.sobreEmpresa.trim().length > LIMITES_VAGA.textoLongo) {
    erros.sobreEmpresa = `Use até ${LIMITES_VAGA.textoLongo} caracteres.`;
  }
  if (form.informacoesAdicionais.trim().length > LIMITES_VAGA.textoLongo) {
    erros.informacoesAdicionais = `Use até ${LIMITES_VAGA.textoLongo} caracteres.`;
  }
  validarLista(erros, "responsabilidades", "Responsabilidades")(form.responsabilidades);
  validarLista(erros, "requisitos", "Requisitos")(form.requisitos);
  validarLista(erros, "etapasProcesso", "Etapas")(form.etapasProcesso);
  return erros;
}

/**
 * Corpo da requisição. Como no site, a data vai como meia-noite UTC do dia escolhido
 * (`new Date("AAAA-MM-DD").toISOString()`). Só chame com um formulário já validado.
 */
export function toPayload(form: NovaVagaForm): NovaVagaPayload {
  const data = parseData(form.dataFinalizacao);
  if (!data || !form.tipoVaga) {
    throw new Error("Formulário de vaga inválido.");
  }
  const opcional = (texto: string) => texto.trim() || null;
  return {
    entidadeId: form.entidadeId,
    titulo: form.titulo.trim(),
    descricao: form.descricao.trim(),
    tipoVaga: form.tipoVaga,
    areas: form.areas,
    linkInscricao: form.linkInscricao.trim(),
    dataFinalizacao: new Date(`${data}T00:00:00.000Z`).toISOString(),
    salario: opcional(form.salario),
    sobreEmpresa: opcional(form.sobreEmpresa),
    responsabilidades: linhas(form.responsabilidades),
    requisitos: linhas(form.requisitos),
    etapasProcesso: linhas(form.etapasProcesso),
    informacoesAdicionais: opcional(form.informacoesAdicionais),
  };
}
