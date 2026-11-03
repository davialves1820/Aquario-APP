import type { Href } from "expo-router";

export type ResolvedLink =
  | { kind: "internal"; href: Href }
  | { kind: "external"; url: string }
  | { kind: "mailto"; url: string }
  | { kind: "invalid" };

const SITE = /^https?:\/\/(www\.)?aquarioufpb\.com/i;

/**
 * Decide como abrir um link vindo de conteúdo (guias, projetos): páginas do site que o app também
 * tem abrem dentro do app; outros `http(s)` vão para o navegador; esquemas desconhecidos são
 * ignorados, já que o conteúdo é editado fora do app.
 */
export function resolveLink(url: string): ResolvedLink {
  const value = url.trim();
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value)) {
    return { kind: "mailto", url: value };
  }
  const path = SITE.test(value) ? value.replace(SITE, "") || "/" : value;
  if (path.startsWith("/")) {
    const [pathname = ""] = path.split(/[?#]/);
    const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
    if (parts[0] === "guias") {
      return {
        kind: "internal",
        href:
          parts.length > 1
            ? { pathname: "/guias/[...partes]", params: { partes: parts.slice(1) } }
            : "/guias",
      };
    }
    if (parts[0] === "entidades" && parts.length === 1) {
      return { kind: "internal", href: "/entidades" };
    }
    if ((parts[0] === "entidade" || parts[0] === "entidades") && parts[1]) {
      return {
        kind: "internal",
        href: { pathname: "/entidades/[slug]", params: { slug: parts[1] } },
      };
    }
    if (parts[0] === "mapas") {
      return { kind: "internal", href: "/mapas" };
    }
    if (parts[0] === "grades-curriculares") {
      return { kind: "internal", href: "/grade" };
    }
    if (parts[0] === "calendario-academico" || parts[0] === "calendario") {
      return { kind: "internal", href: "/calendario" };
    }
    if (parts[0] === "vagas" && parts.length <= 2 && parts[1] !== "novo") {
      return {
        kind: "internal",
        href: parts[1] ? { pathname: "/vagas/[id]", params: { id: parts[1] } } : "/vagas",
      };
    }
    if (parts[0] === "projetos" && parts.length === 2 && parts[1] && parts[1] !== "novo") {
      return {
        kind: "internal",
        href: { pathname: "/projetos/[slug]", params: { slug: parts[1] } },
      };
    }
    // Outras páginas do site abrem no navegador (inclusive a lista de projetos, que o app não tem).
    return { kind: "external", url: `https://www.aquarioufpb.com${path}` };
  }
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(value)) {
    return { kind: "external", url: value };
  }
  return { kind: "invalid" };
}
