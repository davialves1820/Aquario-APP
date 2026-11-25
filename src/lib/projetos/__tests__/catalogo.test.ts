import { autorPrincipal, ordemPorValor, tipoDoFiltro } from "@/lib/projetos/catalogo";
import { makeProjeto } from "@/test-utils/entidades";

describe("catálogo de projetos", () => {
  it("traduz a ordem para os parâmetros da API", () => {
    expect(ordemPorValor("titulo-az")).toMatchObject({ orderBy: "titulo", order: "asc" });
    expect(ordemPorValor("mais-autores")).toMatchObject({ orderBy: "autoresCount", order: "desc" });
  });

  it("traduz o filtro para o tipo da entidade", () => {
    expect(tipoDoFiltro("pessoais")).toBe("PESSOAL");
    expect(tipoDoFiltro("ligas")).toBe("LIGA_ACADEMICA");
    expect(tipoDoFiltro(null)).toBeUndefined();
  });

  it("usa o autor principal, pessoa ou entidade", () => {
    expect(autorPrincipal(makeProjeto())).toBe("ARIA");
    const pessoal = makeProjeto({
      autores: [
        {
          id: "a",
          autorPrincipal: true,
          usuario: { id: "u", nome: "Maria Lima", slug: null, urlFotoPerfil: null },
          entidade: null,
        },
      ],
    });
    expect(autorPrincipal(pessoal)).toBe("Maria Lima");
  });

  it("cai no primeiro autor ou em null", () => {
    const projeto = makeProjeto();
    const semPrincipal = makeProjeto({
      autores: projeto.autores.map(autor => ({ ...autor, autorPrincipal: false })),
    });
    expect(autorPrincipal(semPrincipal)).toBe("ARIA");
    expect(autorPrincipal(makeProjeto({ autores: [] }))).toBeNull();
  });
});
