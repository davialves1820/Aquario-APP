#!/usr/bin/env node
/**
 * Gera `src/content/guias.json` a partir do repositório aquario-guias (o submódulo que o site usa:
 * em produção a página /guias lê esse conteúdo, não `GET /guias`).
 *
 * Uso:
 *   npm run sync:guias                         # clona a branch padrão em uma pasta temporária
 *   npm run sync:guias -- --source ../aquario-guias
 *   npm run sync:guias -- --ref <commit>
 *
 * Estrutura, slugs, títulos e ordem seguem `local-file-guias-provider.ts` do site:
 * pasta raiz = guia; `.md` direto ou pasta com `.md` = seção; `.md` dentro da pasta = subseção.
 * Prefixos `N - ` definem a ordem e saem do título.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix, relative, resolve, sep } from "node:path";

const REPO = "https://github.com/aquario-ufpb/aquario-guias.git";
const CENTRO = "centro-de-informatica";
const OUTPUT = resolve(import.meta.dirname, "../src/content/guias.json");

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function extractPriority(name) {
  const match = name.match(/^(\d+)\s*-\s*(.+)$/);
  return match
    ? { priority: Number.parseInt(match[1], 10), displayName: match[2].trim() }
    : { priority: Infinity, displayName: name };
}

function sortByPriority(names) {
  return [...names].sort((a, b) => {
    const pa = extractPriority(a);
    const pb = extractPriority(b);
    if (pa.priority !== Infinity && pb.priority !== Infinity) {
      return pa.priority - pb.priority;
    }
    if (pa.priority !== Infinity) {
      return -1;
    }
    if (pb.priority !== Infinity) {
      return 1;
    }
    return pa.displayName.localeCompare(pb.displayName);
  });
}

function toSlug(name) {
  return extractPriority(name)
    .displayName.toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toTitle(name) {
  const { displayName } = extractPriority(name);
  if (displayName.includes(" ")) {
    return displayName;
  }
  return displayName
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const isDir = path => statSync(path).isDirectory();
const stripMd = name => name.replace(/\.md$/, "");

/**
 * Troca caminhos relativos (`./assets/x.png`) por URLs da rota `/api/content-images` do site,
 * que resolve cada pasta pelo slug e o arquivo pelo nome.
 */
function rewriteAssets(markdown, mdFile, base, warnings) {
  return markdown.replace(/(!?\[[^\]]*\])\(([^)\s]+)\)/g, (whole, label, target) => {
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(target)) {
      return whole;
    }
    const decoded = decodeURI(target);
    const file = resolve(dirname(mdFile), decoded);
    if (!existsSync(file)) {
      warnings.push(`${relative(base, mdFile)}: arquivo não encontrado ${target}`);
      return whole;
    }
    const parts = relative(base, file).split(sep);
    const name = parts.pop() ?? "";
    const url = posix.join("/api/content-images", ...parts.map(toSlug), encodeURIComponent(name));
    return `${label}(${url})`;
  });
}

function readMd(file, base, warnings) {
  return rewriteAssets(readFileSync(file, "utf8").trim(), file, base, warnings);
}

function main() {
  let source = arg("source");
  let temp;
  if (!source) {
    temp = mkdtempSync(join(tmpdir(), "guias-"));
    git(["clone", "--quiet", REPO, temp]);
    source = temp;
  }
  source = resolve(source);
  const ref = arg("ref");
  if (ref) {
    git(["checkout", "--quiet", ref], source);
  }
  const commit = git(["rev-parse", "HEAD"], source);

  try {
    const base = join(source, CENTRO);
    const warnings = [];
    const guias = sortByPriority(readdirSync(base).filter(name => isDir(join(base, name)))).map(
      guiaDir => {
        const guiaPath = join(base, guiaDir);
        const entries = readdirSync(guiaPath);
        const subfolders = entries.filter(
          name =>
            isDir(join(guiaPath, name)) &&
            readdirSync(join(guiaPath, name)).some(file => file.endsWith(".md"))
        );
        const names = new Set([
          ...entries.filter(name => name.endsWith(".md")).map(stripMd),
          ...subfolders,
        ]);
        const secoes = sortByPriority([...names]).map(secaoName => {
          const mdFile = join(guiaPath, `${secaoName}.md`);
          const folder = join(guiaPath, secaoName);
          const subsecoes =
            existsSync(folder) && isDir(folder)
              ? sortByPriority(
                  readdirSync(folder)
                    .filter(f => f.endsWith(".md"))
                    .map(stripMd)
                ).map(subName => ({
                  slug: toSlug(subName),
                  titulo: toTitle(subName),
                  conteudo: readMd(join(folder, `${subName}.md`), base, warnings),
                }))
              : [];
          return {
            slug: toSlug(secaoName),
            titulo: toTitle(secaoName),
            conteudo: existsSync(mdFile) ? readMd(mdFile, base, warnings) : null,
            subsecoes,
          };
        });
        return { slug: toSlug(guiaDir), titulo: toTitle(guiaDir), secoes };
      }
    );

    const data = { source: { repository: "aquario-ufpb/aquario-guias", commit }, guias };
    writeFileSync(OUTPUT, `${JSON.stringify(data, null, 2)}\n`);
    const total = guias.flatMap(g => g.secoes).reduce((n, s) => n + 1 + s.subsecoes.length, 0);
    console.warn(
      `${basename(OUTPUT)}: ${guias.length} guias, ${total} páginas (commit ${commit.slice(0, 7)})`
    );
    warnings.forEach(warning => console.warn(`aviso: ${warning}`));
  } finally {
    if (temp) {
      rmSync(temp, { recursive: true, force: true });
    }
  }
}

main();
