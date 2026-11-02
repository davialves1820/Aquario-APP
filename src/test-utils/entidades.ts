import type { Entidade, EntidadeDetalhe, Membro } from "@/types/entidade";
import type { Projeto } from "@/types/projeto";

export function makeEntidade(overrides: Partial<Entidade> = {}): Entidade {
  const slug = overrides.slug ?? "aria";
  return {
    id: `e-${slug}`,
    nome: "ARIA",
    slug,
    subtitle: "Laboratório de Aplicações em Inteligência Artificial",
    descricao: "Laboratório de IA do CI.",
    tipo: "LABORATORIO",
    urlFoto: "/api/content-images/entidades/assets/ARIA.png",
    contato: "aria@ci.ufpb.br",
    instagram: "https://www.instagram.com/aria/",
    linkedin: null,
    website: "https://aria.ci.ufpb.br/",
    location: "LIEPE - 1º andar",
    foundingDate: null,
    centro: { id: "c1", nome: "Centro de Informática", sigla: "CI" },
    ...overrides,
  };
}

export function makeMembro(overrides: Partial<Membro> & { nome?: string } = {}): Membro {
  const { nome = "Ana Souza", ...rest } = overrides;
  const id = nome.toLowerCase().replace(/\s+/g, "-");
  return {
    id: `m-${id}`,
    papel: "MEMBRO",
    startedAt: "2025-02-01T00:00:00.000Z",
    endedAt: null,
    cargo: null,
    usuario: {
      id: `u-${id}`,
      nome,
      slug: id,
      urlFotoPerfil: null,
      curso: { id: "k1", nome: "Ciência da Computação" },
    },
    ...rest,
  };
}

export function makeEntidadeDetalhe(overrides: Partial<EntidadeDetalhe> = {}): EntidadeDetalhe {
  return { ...makeEntidade(overrides), membros: [], ...overrides };
}

export function makeProjeto(overrides: Partial<Projeto> = {}): Projeto {
  const slug = overrides.slug ?? "classificador";
  return {
    id: `p-${slug}`,
    titulo: "Classificador de expressões",
    slug,
    subtitulo: "Uma ResNet18 que reconhece sete expressões faciais.",
    textContent: "Resultado de **85,88%** de acurácia.",
    urlImagem: "https://blob.example.com/cover.jpg",
    tags: ["ia", "visão"],
    dataInicio: "2026-03-01T00:00:00.000Z",
    dataFim: null,
    urlRepositorio: "https://github.com/exemplo/classificador",
    urlDemo: null,
    urlOutro: null,
    publicadoEm: "2026-06-01T00:00:00.000Z",
    autores: [
      {
        id: "a1",
        autorPrincipal: true,
        usuario: null,
        entidade: {
          id: "e-aria",
          nome: "ARIA",
          slug: "aria",
          tipo: "LABORATORIO",
          urlFoto: null,
        },
      },
      {
        id: "a2",
        autorPrincipal: false,
        usuario: { id: "u1", nome: "Maria Lima", slug: "maria", urlFotoPerfil: null },
        entidade: null,
      },
    ],
    ...overrides,
  };
}
