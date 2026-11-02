export type Span = { text: string; bold: boolean };

export type Block =
  | { type: "heading"; spans: Span[] }
  | { type: "paragraph"; spans: Span[] }
  | { type: "bullet"; spans: Span[] };

/** `**negrito**` dentro de uma linha. Marcadores sem par ficam como texto. */
export function parseSpans(line: string): Span[] {
  const spans: Span[] = [];
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) {
      continue;
    }
    const bold = /^\*\*[^*]+\*\*$/.test(part);
    spans.push({ text: bold ? part.slice(2, -2) : part, bold });
  }
  return spans;
}

/**
 * Markdown simples dos projetos (`textContent`): títulos `#`, listas `-`/`*` e parágrafos
 * separados por linha em branco. Links e imagens viram texto puro.
 */
export function parseMarkdown(text: string | null | undefined): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", spans: parseSpans(paragraph.join(" ")) });
      paragraph = [];
    }
  };

  for (const raw of (text ?? "").split(/\r?\n/)) {
    const line = raw.trim().replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
    if (!line) {
      flush();
    } else if (/^#{1,6}\s/.test(line)) {
      flush();
      blocks.push({ type: "heading", spans: parseSpans(line.replace(/^#{1,6}\s+/, "")) });
    } else if (/^[-*]\s/.test(line)) {
      flush();
      blocks.push({ type: "bullet", spans: parseSpans(line.replace(/^[-*]\s+/, "")) });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}
