import { parseMarkdown, parseSpans } from "@/lib/text/markdown";

describe("parseSpans", () => {
  it("separa trechos em negrito", () => {
    expect(parseSpans("acurácia de **85%** no teste")).toEqual([
      { text: "acurácia de ", bold: false },
      { text: "85%", bold: true },
      { text: " no teste", bold: false },
    ]);
  });

  it("mantém marcadores sem par como texto", () => {
    expect(parseSpans("2 ** 3")).toEqual([{ text: "2 ** 3", bold: false }]);
  });
});

describe("parseMarkdown", () => {
  it("reconhece títulos, listas e parágrafos", () => {
    const text = "# Resultado\n\nPrimeira linha\ncontinua aqui.\n\n- item **um**\n* item dois";

    expect(parseMarkdown(text)).toEqual([
      { type: "heading", spans: [{ text: "Resultado", bold: false }] },
      { type: "paragraph", spans: [{ text: "Primeira linha continua aqui.", bold: false }] },
      {
        type: "bullet",
        spans: [
          { text: "item ", bold: false },
          { text: "um", bold: true },
        ],
      },
      { type: "bullet", spans: [{ text: "item dois", bold: false }] },
    ]);
  });

  it("transforma links e imagens em texto", () => {
    expect(parseMarkdown("Veja o [repositório](https://x.dev) ![capa](a.png)")).toEqual([
      { type: "paragraph", spans: [{ text: "Veja o repositório capa", bold: false }] },
    ]);
  });

  it("retorna vazio sem texto", () => {
    expect(parseMarkdown(null)).toEqual([]);
    expect(parseMarkdown("\n\n")).toEqual([]);
  });
});
