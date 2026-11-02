import { resolveLink } from "@/lib/links";

describe("resolveLink", () => {
  it("abre no app as páginas do site que o app tem", () => {
    expect(resolveLink("/guias/grupos/pet")).toEqual({
      kind: "internal",
      href: { pathname: "/guias/[...partes]", params: { partes: ["grupos", "pet"] } },
    });
    expect(resolveLink("https://www.aquarioufpb.com/guias")).toEqual({
      kind: "internal",
      href: "/guias",
    });
    expect(resolveLink("https://aquarioufpb.com/entidades")).toEqual({
      kind: "internal",
      href: "/entidades",
    });
    expect(resolveLink("https://www.aquarioufpb.com/entidade/aria")).toEqual({
      kind: "internal",
      href: { pathname: "/entidades/[slug]", params: { slug: "aria" } },
    });
    expect(resolveLink("/mapas?sala=1")).toEqual({ kind: "internal", href: "/mapas" });
    expect(resolveLink("/grades-curriculares")).toEqual({ kind: "internal", href: "/grade" });
    expect(resolveLink("/calendario-academico")).toEqual({ kind: "internal", href: "/calendario" });
  });

  it("abre vagas no app, menos a criação de vaga", () => {
    expect(resolveLink("/vagas")).toEqual({ kind: "internal", href: "/vagas" });
    expect(resolveLink("https://www.aquarioufpb.com/vagas/v1")).toEqual({
      kind: "internal",
      href: { pathname: "/vagas/[id]", params: { id: "v1" } },
    });
    expect(resolveLink("/vagas/novo")).toEqual({
      kind: "external",
      url: "https://www.aquarioufpb.com/vagas/novo",
    });
  });

  it("abre o detalhe de projeto no app (usado pelas notificações)", () => {
    expect(resolveLink("/projetos/robo")).toEqual({
      kind: "internal",
      href: { pathname: "/projetos/[slug]", params: { slug: "robo" } },
    });
    expect(resolveLink("/projetos/novo")).toEqual({
      kind: "external",
      url: "https://www.aquarioufpb.com/projetos/novo",
    });
  });

  it("manda para o navegador o resto do site e links externos", () => {
    expect(resolveLink("/projetos")).toEqual({
      kind: "external",
      url: "https://www.aquarioufpb.com/projetos",
    });
    expect(resolveLink("https://www.petccufpb.com.br/")).toEqual({
      kind: "external",
      url: "https://www.petccufpb.com.br/",
    });
  });

  it("aceita e-mail e ignora esquemas desconhecidos", () => {
    expect(resolveLink("mailto:ci@ufpb.br")).toEqual({ kind: "mailto", url: "mailto:ci@ufpb.br" });
    expect(resolveLink("javascript:alert(1)")).toEqual({ kind: "invalid" });
    expect(resolveLink("intent://x")).toEqual({ kind: "invalid" });
    expect(resolveLink("./assets/a.png")).toEqual({ kind: "invalid" });
  });
});
