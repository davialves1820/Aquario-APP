#!/usr/bin/env node
/**
 * Gera `src/content/mapas.json` a partir do repositório aquario-mapas (o mesmo submódulo do site).
 *
 * Uso:
 *   npm run sync:mapas                         # clona a branch padrão em uma pasta temporária
 *   npm run sync:mapas -- --source ../aquario-mapas
 *   npm run sync:mapas -- --ref <commit>       # fixa um commit
 *
 * Os arquivos .ts do aquario-mapas só têm `import type` e `export const`, então o Node os carrega
 * com `--experimental-strip-types`. A composição dos prédios espelha
 * `src/lib/client/api/mapas_providers/local-file-mapas-provider.ts` do site.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = "https://github.com/aquario-ufpb/aquario-mapas.git";
const CENTRO = "centro-de-informatica";
const OUTPUT = resolve(import.meta.dirname, "../src/content/mapas.json");

/** Mesmos ids e nomes de prédio usados pelo site. */
const PREDIOS = {
  ci: { id: "centro-de-informatica", name: "CI", code: "CI" },
  laser: { id: "laser", name: "LASER", code: "LASER" },
};

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function load(file) {
  return import(pathToFileURL(file).href);
}

function single(module, file) {
  const values = Object.values(module);
  if (values.length !== 1) {
    throw new Error(`${file} deveria exportar um único valor`);
  }
  return values[0];
}

async function main() {
  let source = arg("source");
  let temp;
  if (!source) {
    temp = mkdtempSync(join(tmpdir(), "mapas-"));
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
    const { professors } = await load(join(base, "professores.ts"));
    const professores = Object.fromEntries(
      professors.map(({ id, name, department, sigaa }) => [id, { id, name, department, sigaa }])
    );

    const buildings = [];
    for (const dir of readdirSync(join(base, "mapas")).sort()) {
      const floors = [];
      for (const file of readdirSync(join(base, "mapas", dir)).filter(f => f.endsWith(".ts"))) {
        const layout = single(await load(join(base, "mapas", dir, file)), file);
        const salasFile = join(base, "salas", dir, file);
        const rooms = existsSync(salasFile) ? single(await load(salasFile), salasFile) : [];
        const byId = new Map(rooms.map(room => [room.id, room]));
        floors.push({
          id: layout.id,
          name: layout.name,
          level: layout.level,
          blueprint: { width: layout.blueprint.width, height: layout.blueprint.height },
          // Mesmo fallback do `loadFloorData` do site para salas sem metadados.
          rooms: layout.rooms.map(({ id, shapes }) => ({
            ...(byId.get(id) ?? { id, location: id, type: "other" }),
            shapes,
          })),
        });
      }
      floors.sort((a, b) => a.level - b.level);
      const predio = PREDIOS[dir] ?? { id: dir, name: dir.toUpperCase(), code: dir.toUpperCase() };
      buildings.push({ ...predio, floors });
    }

    const data = {
      source: { repository: "aquario-ufpb/aquario-mapas", commit },
      professors: professores,
      buildings,
    };
    writeFileSync(OUTPUT, `${JSON.stringify(data, null, 2)}\n`);
    const rooms = buildings.flatMap(b => b.floors).reduce((n, f) => n + f.rooms.length, 0);
    console.warn(
      `${basename(OUTPUT)}: ${buildings.length} prédios, ${rooms} salas (commit ${commit.slice(0, 7)})`
    );
  } finally {
    if (temp) {
      rmSync(temp, { recursive: true, force: true });
    }
  }
}

await main();
