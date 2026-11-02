import {
  findGuia,
  findPagina,
  guiaDoCurso,
  guiasData,
  paginasDoGuia,
  toSlug,
  vizinhas,
} from "@/lib/guias/guias";
import { resolveLink } from "@/lib/links";
import { parseMarkdown } from "@/lib/text/markdown";
import type { GuiasData } from "@/types/guia";

const data: GuiasData = {
  source: { repository: "aquario-ufpb/aquario-guias", commit: "abc" },
  guias: [
    {
      slug: "ciencia-da-computacao",
      titulo: "Ciencia da Computação",
      secoes: [
        { slug: "sobre-o-curso", titulo: "Sobre o Curso", conteudo: "Texto", subsecoes: [] },
        {
          slug: "estrutura-cc",
          titulo: "Estrutura CC",
          conteudo: null,
          subsecoes: [
            { slug: "complementares", titulo: "Complementares", conteudo: "A" },
            { slug: "atividades", titulo: "Atividades", conteudo: "B" },
          ],
        },
      ],
    },
  ],
};

describe("navegação nos guias", () => {
  it("lista as páginas em ordem de leitura", () => {
    const guia = findGuia("ciencia-da-computacao", data);
    expect(guia && paginasDoGuia(guia).map(p => p.partes.join("/"))).toEqual([
      "ciencia-da-computacao/sobre-o-curso",
      "ciencia-da-computacao/estrutura-cc",
      "ciencia-da-computacao/estrutura-cc/complementares",
      "ciencia-da-computacao/estrutura-cc/atividades",
    ]);
  });

  it("encontra seção e subseção pelo caminho da URL do site", () => {
    expect(findPagina(["ciencia-da-computacao", "sobre-o-curso"], data)?.conteudo).toBe("Texto");
    expect(findPagina(["ciencia-da-computacao", "estrutura-cc", "atividades"], data)?.titulo).toBe(
      "Atividades"
    );
    expect(findPagina(["ciencia-da-computacao", "estrutura-cc", "x"], data)).toBeNull();
    expect(findPagina(["ciencia-da-computacao"], data)).toBeNull();
    expect(findPagina(["outro", "sobre-o-curso"], data)).toBeNull();
    expect(
      findPagina(["ciencia-da-computacao", "estrutura-cc", "atividades", "a"], data)
    ).toBeNull();
  });

  it("aponta a página anterior e a seguinte", () => {
    const pagina = findPagina(["ciencia-da-computacao", "estrutura-cc"], data);
    const { anterior, proxima } = pagina ? vizinhas(pagina) : { anterior: null, proxima: null };
    expect(anterior?.titulo).toBe("Sobre o Curso");
    expect(proxima?.titulo).toBe("Complementares");

    const primeira = findPagina(["ciencia-da-computacao", "sobre-o-curso"], data);
    expect(primeira && vizinhas(primeira).anterior).toBeNull();
  });

  it("associa o curso do usuário ao guia pelo nome", () => {
    expect(toSlug("Ciência da Computação")).toBe("ciencia-da-computacao");
    expect(guiaDoCurso("Ciência da Computação", data)?.slug).toBe("ciencia-da-computacao");
    expect(guiaDoCurso("Matemática", data)).toBeNull();
    expect(guiaDoCurso(undefined, data)).toBeNull();
  });
});

describe("conteúdo empacotado (src/content/guias.json)", () => {
  it("tem os mesmos guias do índice do site", () => {
    expect(guiasData.guias.map(guia => guia.titulo)).toEqual([
      "Bem Vindo",
      "Grupos",
      "Informações",
      "Ciencia da Computação",
      "Ciencia de Dados e Inteligencia Artificial",
      "Engenharia da Computação",
    ]);
  });

  it("tem guia para os três cursos do CI", () => {
    for (const curso of [
      "Ciência da Computação",
      "Ciência de Dados e Inteligência Artificial",
      "Engenharia da Computação",
    ]) {
      expect(guiaDoCurso(curso)).not.toBeNull();
    }
  });

  it("toda página tem texto ou subseções", () => {
    for (const guia of guiasData.guias) {
      for (const pagina of paginasDoGuia(guia)) {
        expect(Boolean(pagina.conteudo) || pagina.secao.subsecoes.length > 0).toBe(true);
      }
    }
  });

  it("imagens apontam para a API e links internos para páginas que existem", () => {
    const blocks = guiasData.guias
      .flatMap(paginasDoGuia)
      .flatMap(pagina => parseMarkdown(pagina.conteudo));
    const imagens = blocks.flatMap(block => (block.type === "image" ? [block.url] : []));
    expect(imagens.length).toBeGreaterThan(0);
    expect(imagens.every(url => /^(\/api\/content-images\/|https:\/\/)/.test(url))).toBe(true);

    const links = blocks.flatMap(block =>
      "spans" in block ? block.spans.flatMap(span => (span.type === "link" ? [span.url] : [])) : []
    );
    for (const url of links) {
      const link = resolveLink(url);
      expect(link.kind).not.toBe("invalid");
      if (
        link.kind === "internal" &&
        typeof link.href === "object" &&
        link.href.pathname === "/guias/[...partes]"
      ) {
        const partes = (link.href.params as { partes: string[] }).partes;
        expect(findPagina(partes) ?? findGuia(partes[0] ?? "")).not.toBeNull();
      }
    }
  });
});
