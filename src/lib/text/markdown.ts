export type Span =
  | { type: "text"; text: string; bold: boolean }
  | { type: "link"; text: string; url: string; bold: boolean };

export type Block =
  | { type: "heading"; level: number; spans: Span[] }
  | { type: "paragraph"; spans: Span[] }
  | { type: "bullet"; spans: Span[] }
  | { type: "numbered"; number: number; spans: Span[] }
  | { type: "image"; alt: string; url: string };

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;
const IMAGE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
/** URL solta no texto; pontuação no fim (`.`, `,`, `;`...) fica fora do link. */
const BARE_URL = /(https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"])/g;

function textSpans(text: string, bold: boolean): Span[] {
  return text
    .split(BARE_URL)
    .filter(Boolean)
    .map(part =>
      /^https?:\/\//.test(part)
        ? { type: "link", text: part, url: part, bold }
        : { type: "text", text: part, bold }
    );
}

/**
 * Negrito `**x**`, links `[texto](url)` e URLs soltas dentro de uma linha.
 * Marcadores sem par ficam como texto.
 */
export function parseSpans(line: string, bold = false): Span[] {
  const spans: Span[] = [];
  for (const part of line.split(INLINE)) {
    if (!part) {
      continue;
    }
    const link = part.match(LINK);
    if (link?.[1] && link[2]) {
      spans.push({ type: "link", text: link[1], url: link[2], bold });
    } else if (/^\*\*[^*]+\*\*$/.test(part)) {
      spans.push(...parseSpans(part.slice(2, -2), true));
    } else {
      spans.push(...textSpans(part, bold));
    }
  }
  return spans;
}

/**
 * Markdown simples dos guias e projetos: títulos `#`, listas `-`/`*` e `1.`, imagens, links, negrito
 * e parágrafos separados por linha em branco.
 */
export function parseMarkdown(text: string | null | undefined): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    const joined = paragraph.join(" ").trim();
    if (joined) {
      blocks.push({ type: "paragraph", spans: parseSpans(joined) });
    }
    paragraph = [];
  };

  for (const raw of (text ?? "").split(/\r?\n/)) {
    let line = raw.trim();
    const images = [...line.matchAll(IMAGE)];
    if (images.length) {
      line = line.replace(IMAGE, "").trim();
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (!line) {
      if (!images.length) {
        flush();
      }
    } else if (heading?.[1] && heading[2] !== undefined) {
      flush();
      blocks.push({ type: "heading", level: heading[1].length, spans: parseSpans(heading[2]) });
    } else if (bullet?.[1] !== undefined) {
      flush();
      blocks.push({ type: "bullet", spans: parseSpans(bullet[1]) });
    } else if (numbered?.[1] && numbered[2] !== undefined) {
      flush();
      blocks.push({
        type: "numbered",
        number: Number(numbered[1]),
        spans: parseSpans(numbered[2]),
      });
    } else {
      paragraph.push(line);
    }

    if (images.length) {
      flush();
      for (const image of images) {
        blocks.push({ type: "image", alt: image[1] ?? "", url: image[2] ?? "" });
      }
    }
  }
  flush();
  return blocks;
}
