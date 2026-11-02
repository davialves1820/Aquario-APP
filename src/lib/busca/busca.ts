import type { Href } from "expo-router";

import { TIPO_LABEL } from "@/lib/entidades/entidades";
import { guiasData, paginasDoGuia } from "@/lib/guias/guias";
import { resolveLink } from "@/lib/links";
import { searchRooms } from "@/lib/mapas/mapas";
import { TIPO_VAGA_LABEL } from "@/lib/vagas/vagas";
import type { TipoEntidade } from "@/types/entidade";
import type { GuiasData } from "@/types/guia";
import type { SearchResponse } from "@/types/search";
import type { TipoVaga } from "@/types/vaga";

/** Busca no aparelho (guias e salas) a partir de 2 caracteres. */
export const LOCAL_MIN_LENGTH = 2;
const LOCAL_LIMIT = 5;

export type ResultItem = {
  key: string;
  titulo: string;
  subtitulo?: string;
  /** Logo ou foto, quando houver. */
  imagem?: string | null;
  /** Rota do app, ou URL do site para abrir no navegador. */
  destino: { kind: "app"; href: Href } | { kind: "web"; url: string };
};

export type ResultSection = { title: string; data: ResultItem[] };

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Páginas dos guias empacotados cujo título (ou o do guia) contém o termo. */
export function searchGuias(query: string, data: GuiasData = guiasData): ResultItem[] {
  const termo = semAcento(query.trim());
  if (termo.length < LOCAL_MIN_LENGTH) {
    return [];
  }
  return data.guias
    .flatMap(paginasDoGuia)
    .filter(pagina => semAcento(`${pagina.titulo} ${pagina.secao.titulo}`).includes(termo))
    .slice(0, LOCAL_LIMIT)
    .map(pagina => ({
      key: `guia:${pagina.partes.join("/")}`,
      titulo: pagina.titulo,
      subtitulo: pagina.subsecao
        ? `${pagina.guia.titulo} · ${pagina.secao.titulo}`
        : pagina.guia.titulo,
      destino: {
        kind: "app",
        href: { pathname: "/guias/[...partes]", params: { partes: pagina.partes } },
      },
    }));
}

export function searchSalas(query: string): ResultItem[] {
  if (query.trim().length < LOCAL_MIN_LENGTH) {
    return [];
  }
  return searchRooms(query)
    .slice(0, LOCAL_LIMIT)
    .map(({ building, floor, room }) => ({
      key: `sala:${building.id}:${room.id}`,
      titulo: room.location,
      subtitulo: `${building.name} · ${floor.name}`,
      destino: { kind: "app", href: { pathname: "/mapas", params: { room: room.id } } },
    }));
}

function destinoDoLink(url: string): ResultItem["destino"] | null {
  const link = resolveLink(url);
  if (link.kind === "internal") {
    return { kind: "app", href: link.href };
  }
  return link.kind === "external" ? { kind: "web", url: link.url } : null;
}

/** Resultados da API que o app sabe abrir, já com a rota de cada um. */
export function remoteSections(response: SearchResponse | undefined): ResultSection[] {
  if (!response) {
    return [];
  }
  const { paginas, entidades, projetos, vagas, disciplinas } = response.results;
  return [
    {
      title: "Páginas",
      data: paginas.flatMap(pagina => {
        const destino = destinoDoLink(pagina.url);
        return destino
          ? [
              {
                key: `pagina:${pagina.id}`,
                titulo: pagina.titulo,
                subtitulo: pagina.descricao,
                destino,
              },
            ]
          : [];
      }),
    },
    {
      title: "Entidades",
      data: entidades.flatMap(entidade =>
        entidade.slug
          ? [
              {
                key: `entidade:${entidade.id}`,
                titulo: entidade.nome,
                subtitulo: TIPO_LABEL[entidade.tipo as TipoEntidade] ?? undefined,
                imagem: entidade.imagePath,
                destino: {
                  kind: "app" as const,
                  href: { pathname: "/entidades/[slug]", params: { slug: entidade.slug } },
                },
              },
            ]
          : []
      ),
    },
    {
      title: "Projetos",
      data: projetos.map(projeto => ({
        key: `projeto:${projeto.id}`,
        titulo: projeto.titulo,
        subtitulo: projeto.subtitulo ?? undefined,
        destino: {
          kind: "app" as const,
          href: { pathname: "/projetos/[slug]", params: { slug: projeto.slug } },
        },
      })),
    },
    {
      title: "Vagas",
      data: vagas.map(vaga => ({
        key: `vaga:${vaga.id}`,
        titulo: vaga.titulo,
        subtitulo: TIPO_VAGA_LABEL[vaga.tipoVaga as TipoVaga] ?? undefined,
        destino: {
          kind: "app" as const,
          href: { pathname: "/vagas/[id]", params: { id: vaga.id } },
        },
      })),
    },
    {
      title: "Disciplinas",
      data: disciplinas.map(disciplina => ({
        key: `disciplina:${disciplina.id}`,
        titulo: disciplina.nome,
        subtitulo: disciplina.codigo,
        destino: {
          kind: "app" as const,
          href: { pathname: "/grade/[codigo]", params: { codigo: disciplina.codigo } },
        },
      })),
    },
  ];
}

/** Locais primeiro (respondem na hora e offline), depois a API; seções vazias saem. */
export function buildSections(query: string, response: SearchResponse | undefined) {
  return [
    { title: "Guias", data: searchGuias(query) },
    { title: "Salas", data: searchSalas(query) },
    ...remoteSections(response),
  ].filter(section => section.data.length > 0);
}
