import { buildSections, remoteSections, searchGuias, searchSalas } from "@/lib/busca/busca";
import type { SearchResponse } from "@/types/search";

const response = {
  query: "dados",
  results: {
    paginas: [
      { id: "mapas", titulo: "Mapas", descricao: "Mapas do CI", url: "/mapas" },
      { id: "sobre", titulo: "Sobre", descricao: "Sobre o Aquário", url: "/sobre" },
    ],
    entidades: [
      { id: "e1", nome: "Zoox Smart Data", slug: "zoox", tipo: "EMPRESA", imagePath: "/a.png" },
      { id: "e2", nome: "Sem slug", slug: null, tipo: "GRUPO", imagePath: null },
    ],
    vagas: [{ id: "v1", titulo: "Estágio em Dados", tipoVaga: "ESTAGIO" }],
    projetos: [{ id: "p1", titulo: "TAIL", slug: "tail", subtitulo: null }],
    disciplinas: [{ id: "d1", codigo: "GDCOC0096", nome: "VISUALIZAÇÃO DE DADOS" }],
    // A API também manda guias de exemplo, cursos e usuários: o app não tem telas para eles.
    guias: [{ id: "g", titulo: "Guia de exemplo" }],
    cursos: [{ id: "c", nome: "CDIA" }],
    usuarios: [{ id: "u", nome: "Fulano" }],
  },
} as unknown as SearchResponse;

describe("resultados da API", () => {
  it("leva cada categoria para a tela do app", () => {
    const sections = remoteSections(response);
    const destinos = Object.fromEntries(
      sections.map(section => [section.title, section.data.map(item => item.destino)])
    );

    expect(destinos["Entidades"]).toEqual([
      { kind: "app", href: { pathname: "/entidades/[slug]", params: { slug: "zoox" } } },
    ]);
    expect(destinos["Projetos"]).toEqual([
      { kind: "app", href: { pathname: "/projetos/[slug]", params: { slug: "tail" } } },
    ]);
    expect(destinos["Vagas"]).toEqual([
      { kind: "app", href: { pathname: "/vagas/[id]", params: { id: "v1" } } },
    ]);
    expect(destinos["Disciplinas"]).toEqual([
      { kind: "app", href: { pathname: "/grade/[codigo]", params: { codigo: "GDCOC0096" } } },
    ]);
    expect(destinos["Páginas"]).toEqual([
      { kind: "app", href: "/mapas" },
      { kind: "web", url: "https://www.aquarioufpb.com/sobre" },
    ]);
  });

  it("ignora guias de exemplo, cursos, usuários e entidades sem slug", () => {
    const titulos = remoteSections(response).flatMap(section => section.data.map(i => i.titulo));
    expect(titulos).not.toContain("Guia de exemplo");
    expect(titulos).not.toContain("CDIA");
    expect(titulos).not.toContain("Fulano");
    expect(titulos).not.toContain("Sem slug");
  });

  it("traduz tipos para rótulos", () => {
    const sections = remoteSections(response);
    expect(sections.find(s => s.title === "Entidades")?.data[0]?.subtitulo).toBe("Empresa");
    expect(sections.find(s => s.title === "Vagas")?.data[0]?.subtitulo).toBe("Estágio");
  });
});

describe("busca no aparelho", () => {
  it("encontra páginas dos guias empacotados pelo título", () => {
    const [primeiro] = searchGuias("transp");
    expect(primeiro?.titulo).toBe("Transporte");
    expect(primeiro?.destino).toEqual({
      kind: "app",
      href: { pathname: "/guias/[...partes]", params: { partes: ["informacoes", "transporte"] } },
    });
    expect(searchGuias("x")).toEqual([]);
  });

  it("encontra salas dos mapas", () => {
    const [sala] = searchSalas("ci 312");
    expect(sala?.titulo).toBe("CI 312");
    expect(sala?.destino).toEqual({
      kind: "app",
      href: { pathname: "/mapas", params: { room: "ci-312" } },
    });
  });

  it("junta locais e remotos, sem seções vazias", () => {
    expect(buildSections("transporte", undefined).map(s => s.title)).toEqual(["Guias"]);
    expect(buildSections("zzzz", undefined)).toEqual([]);
    expect(buildSections("dados", response).map(s => s.title)).toEqual([
      "Páginas",
      "Entidades",
      "Projetos",
      "Vagas",
      "Disciplinas",
    ]);
  });
});
