import { parseMarkdown, parseSpans } from "@/lib/text/markdown";

const text = (value: string, bold = false) => ({ type: "text", text: value, bold });

describe("parseSpans", () => {
  it("separa trechos em negrito", () => {
    expect(parseSpans("acurácia de **85%** no teste")).toEqual([
      text("acurácia de "),
      text("85%", true),
      text(" no teste"),
    ]);
  });

  it("reconhece links, inclusive dentro de negrito", () => {
    expect(
      parseSpans("Veja o [PPC](https://ufpb.br/ppc.pdf) e **o [SACI](https://sa.ci)**")
    ).toEqual([
      text("Veja o "),
      { type: "link", text: "PPC", url: "https://ufpb.br/ppc.pdf", bold: false },
      text(" e "),
      text("o ", true),
      { type: "link", text: "SACI", url: "https://sa.ci", bold: true },
    ]);
  });

  it("mantém marcadores sem par como texto", () => {
    expect(parseSpans("2 ** 3 [sem link]")).toEqual([text("2 ** 3 [sem link]")]);
  });

  it("torna clicáveis as URLs soltas, sem a pontuação final", () => {
    const url = "https://sa.ci.ufpb.br/salas/ci";
    expect(parseSpans(`Acesse: ${url}.`)).toEqual([
      text("Acesse: "),
      { type: "link", text: url, url, bold: false },
      text("."),
    ]);
  });
});

describe("parseMarkdown", () => {
  it("reconhece títulos com nível, listas e parágrafos", () => {
    const markdown =
      "# Resultado\n\nPrimeira linha\ncontinua aqui.\n\n### Detalhes\n- item **um**\n* item dois\n1. passo\n2) outro";

    expect(parseMarkdown(markdown)).toEqual([
      { type: "heading", level: 1, spans: [text("Resultado")] },
      { type: "paragraph", spans: [text("Primeira linha continua aqui.")] },
      { type: "heading", level: 3, spans: [text("Detalhes")] },
      { type: "bullet", spans: [text("item "), text("um", true)] },
      { type: "bullet", spans: [text("item dois")] },
      { type: "numbered", number: 1, spans: [text("passo")] },
      { type: "numbered", number: 2, spans: [text("outro")] },
    ]);
  });

  it("separa imagens em blocos próprios, mesmo no meio do texto", () => {
    expect(
      parseMarkdown("Mapa abaixo:\n![Mapa de paradas](/api/content-images/a.png)\nFim.")
    ).toEqual([
      { type: "paragraph", spans: [text("Mapa abaixo:")] },
      { type: "image", alt: "Mapa de paradas", url: "/api/content-images/a.png" },
      { type: "paragraph", spans: [text("Fim.")] },
    ]);
  });

  it("retorna vazio sem texto", () => {
    expect(parseMarkdown(null)).toEqual([]);
    expect(parseMarkdown("\n\n")).toEqual([]);
  });
});
