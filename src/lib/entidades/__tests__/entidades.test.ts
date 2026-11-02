import {
  filterEntidades,
  getLinks,
  safeUrl,
  splitMembros,
  tiposPresentes,
} from "@/lib/entidades/entidades";
import { makeEntidade, makeMembro } from "@/test-utils/entidades";

const entidades = [
  makeEntidade({ slug: "tril", nome: "TRIL", subtitle: "Laboratório de Robótica" }),
  makeEntidade({ slug: "aria", nome: "ARIA", subtitle: "Inteligência Artificial" }),
  makeEntidade({ slug: "ca", nome: "CA de Computação", subtitle: null, tipo: "CENTRO_ACADEMICO" }),
];

describe("filterEntidades", () => {
  it("ordena por nome e filtra por tipo", () => {
    expect(filterEntidades(entidades, "", null).map(item => item.slug)).toEqual([
      "aria",
      "ca",
      "tril",
    ]);
    expect(filterEntidades(entidades, "", "CENTRO_ACADEMICO").map(item => item.slug)).toEqual([
      "ca",
    ]);
  });

  it("busca por nome, subtítulo ou slug, sem acento", () => {
    expect(filterEntidades(entidades, "robotica", null).map(item => item.slug)).toEqual(["tril"]);
    expect(filterEntidades(entidades, "computacao", null).map(item => item.slug)).toEqual(["ca"]);
    expect(filterEntidades(entidades, "ARI", null).map(item => item.slug)).toEqual(["aria"]);
    expect(filterEntidades(entidades, "xyz", null)).toEqual([]);
  });

  it("lista os tipos presentes na ordem dos rótulos", () => {
    expect(tiposPresentes(entidades)).toEqual(["LABORATORIO", "CENTRO_ACADEMICO"]);
  });
});

describe("splitMembros", () => {
  const now = new Date("2026-11-01T00:00:00.000Z");

  it("separa atuais e antigos, em ordem de nome", () => {
    const { atuais, antigos } = splitMembros(
      [
        makeMembro({ nome: "Bruno" }),
        makeMembro({ nome: "Ana", endedAt: "2027-01-01T00:00:00.000Z" }),
        makeMembro({ nome: "Carla", endedAt: "2025-11-01T00:00:00.000Z" }),
      ],
      now
    );

    expect(atuais.map(item => item.usuario.nome)).toEqual(["Ana", "Bruno"]);
    expect(antigos.map(item => item.usuario.nome)).toEqual(["Carla"]);
  });

  it("mostra uma vez quem tem vários vínculos, priorizando o ativo", () => {
    const antigo = makeMembro({ nome: "Ana", id: "m-old", endedAt: "2024-01-01T00:00:00.000Z" });
    const atual = makeMembro({ nome: "Ana", id: "m-new" });

    const { atuais, antigos } = splitMembros([antigo, atual], now);

    expect(atuais.map(item => item.id)).toEqual(["m-new"]);
    expect(antigos).toEqual([]);
  });
});

describe("links", () => {
  it("aceita só http(s) e completa domínios sem esquema", () => {
    expect(safeUrl("https://aria.ci.ufpb.br")).toBe("https://aria.ci.ufpb.br");
    expect(safeUrl("aria.ci.ufpb.br/sobre")).toBe("https://aria.ci.ufpb.br/sobre");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("  ")).toBeNull();
    expect(safeUrl(null)).toBeNull();
  });

  it("monta site, redes e e-mail válidos", () => {
    expect(getLinks(makeEntidade({ linkedin: "intent://x" }))).toEqual([
      { label: "Site", url: "https://aria.ci.ufpb.br/" },
      { label: "Instagram", url: "https://www.instagram.com/aria/" },
      { label: "E-mail", url: "mailto:aria@ci.ufpb.br" },
    ]);
    expect(
      getLinks(makeEntidade({ website: null, instagram: null, contato: "não divulgado" }))
    ).toEqual([]);
  });
});
