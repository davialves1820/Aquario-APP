import { env } from "@/lib/config/env";

/**
 * A API devolve algumas imagens com caminho relativo à própria origem
 * (ex.: `/api/content-images/entidades/assets/ARIA.png`); no app elas precisam de URL absoluta.
 */
export function resolveMediaUrl(path: string | null | undefined, apiUrl = env.apiUrl) {
  if (!path) {
    return null;
  }
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  const origin = apiUrl.match(/^https?:\/\/[^/]+/)?.[0] ?? "";
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}
