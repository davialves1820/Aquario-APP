import type { Usuario } from "@/types/usuario";
import type { AutorProjeto, Projeto, StatusProjeto } from "@/types/projeto";

/** Limites do schema de projetos da API (`src/lib/shared/validations/projetos.ts`). */
export const LIMITES_PROJETO = {
  titulo: 255,
  subtitulo: 500,
  texto: 50000,
  tag: 50,
} as const;

/** "Postando como": o próprio perfil ou o id de uma entidade que o usuário administra. */
export const POSTAR_COMO_USUARIO = "__usuario__";

export type CoAutor = { tipo: "usuario" | "entidade"; id: string; nome: string };

export type ProjetoForm = {
  postarComo: string;
  titulo: string;
  subtitulo: string;
  textContent: string;
  urlImagem: string | null;
  /** Digitados como MM/AAAA (o site usa um seletor de mês). */
  dataInicio: string;
  dataFim: string;
  urlRepositorio: string;
  urlDemo: string;
  urlOutro: string;
  /** Separadas por vírgula. */
  tags: string;
  coAutores: CoAutor[];
  status: StatusProjeto;
};

export const PROJETO_VAZIO: ProjetoForm = {
  postarComo: POSTAR_COMO_USUARIO,
  titulo: "",
  subtitulo: "",
  textContent: "",
  urlImagem: null,
  dataInicio: "",
  dataFim: "",
  urlRepositorio: "",
  urlDemo: "",
  urlOutro: "",
  tags: "",
  coAutores: [],
  status: "PUBLICADO",
};

export const STATUS_LABEL: Record<StatusProjeto, string> = {
  PUBLICADO: "Publicado",
  RASCUNHO: "Rascunho (só autores veem)",
  ARQUIVADO: "Arquivado",
};

export type AutorPayload = { usuarioId?: string; entidadeId?: string; autorPrincipal: boolean };

export type ProjetoCampos = {
  titulo: string;
  subtitulo: string | null;
  textContent: string;
  urlImagem: string | null;
  dataInicio: string | null;
  dataFim: string | null;
  urlRepositorio: string | null;
  urlDemo: string | null;
  urlOutro: string | null;
  tags: string[];
  status: StatusProjeto;
};

/** Corpo de `POST /projetos`. */
export type NovoProjetoPayload = ProjetoCampos & { slug: string; autores: AutorPayload[] };

export type ErrosProjeto = Partial<Record<keyof ProjetoForm, string>>;

/** Mesma geração do site: texto normalizado + sufixo aleatório de 8 dígitos hexadecimais. */
export function gerarSlug(titulo: string, aleatorio: () => number = Math.random): string {
  const sufixo = aleatorio().toString(16).slice(2, 10).padEnd(8, "0");
  const base = titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base ? `${base}-${sufixo}` : sufixo;
}

/** `MM/AAAA` → primeiro (início) ou último (fim) dia do mês, como `AAAA-MM-DD`. */
export function parseMesAno(texto: string, tipo: "inicio" | "fim"): string | null {
  const match = /^(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!match) {
    return null;
  }
  const mes = Number(match[1]);
  const ano = Number(match[2]);
  if (mes < 1 || mes > 12) {
    return null;
  }
  const dia = tipo === "inicio" ? 1 : new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Data ISO da API → `MM/AAAA` (as datas do projeto são guardadas em UTC). */
export function formatMesAno(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const data = new Date(iso);
  return `${String(data.getUTCMonth() + 1).padStart(2, "0")}/${data.getUTCFullYear()}`;
}

/** Tags como a API guarda: minúsculas, sem espaços nas pontas, sem vazias nem repetidas. */
export function parseTags(texto: string): string[] {
  return [
    ...new Set(
      texto
        .split(",")
        .map(tag => tag.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

function urlHttp(texto: string): boolean {
  try {
    const url = new URL(texto);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Mesmas regras do formulário do site e do schema da API. Sem erros, devolve `{}`. */
export function validarProjeto(form: ProjetoForm): ErrosProjeto {
  const erros: ErrosProjeto = {};
  const titulo = form.titulo.trim();
  if (!titulo) {
    erros.titulo = "O título do projeto é obrigatório.";
  } else if (titulo.length > LIMITES_PROJETO.titulo) {
    erros.titulo = `O título pode ter até ${LIMITES_PROJETO.titulo} caracteres.`;
  }
  if (form.subtitulo.trim().length > LIMITES_PROJETO.subtitulo) {
    erros.subtitulo = `O subtítulo pode ter até ${LIMITES_PROJETO.subtitulo} caracteres.`;
  }
  if (form.textContent.length > LIMITES_PROJETO.texto) {
    erros.textContent = `O texto pode ter até ${LIMITES_PROJETO.texto.toLocaleString("pt-BR")} caracteres.`;
  }
  for (const campo of ["urlRepositorio", "urlDemo", "urlOutro"] as const) {
    const valor = form[campo].trim();
    if (valor && !urlHttp(valor)) {
      erros[campo] = "Use um link completo, começando com https://.";
    }
  }
  const inicio = form.dataInicio.trim() ? parseMesAno(form.dataInicio, "inicio") : null;
  const fim = form.dataFim.trim() ? parseMesAno(form.dataFim, "fim") : null;
  if (form.dataInicio.trim() && !inicio) {
    erros.dataInicio = "Use o formato MM/AAAA.";
  }
  if (form.dataFim.trim() && !fim) {
    erros.dataFim = "Use o formato MM/AAAA.";
  } else if (inicio && fim && fim < inicio) {
    erros.dataFim = "O fim deve ser depois do início.";
  }
  if (parseTags(form.tags).some(tag => tag.length > LIMITES_PROJETO.tag)) {
    erros.tags = `Cada tag pode ter até ${LIMITES_PROJETO.tag} caracteres.`;
  }
  return erros;
}

const chaveAutor = (autor: AutorPayload) =>
  autor.usuarioId ? `usuario:${autor.usuarioId}` : `entidade:${autor.entidadeId}`;

/**
 * Autor principal pelo "postando como" e os coautores na ordem escolhida, sem repetir o
 * principal (a API tem índice único por projeto + autor), como no site.
 */
export function montarAutores(
  postarComo: string,
  usuarioId: string,
  coAutores: readonly CoAutor[]
): AutorPayload[] {
  const principal: AutorPayload =
    postarComo === POSTAR_COMO_USUARIO
      ? { usuarioId, autorPrincipal: true }
      : { entidadeId: postarComo, autorPrincipal: true };
  const autores = [principal];
  const vistos = new Set([chaveAutor(principal)]);
  for (const co of coAutores) {
    const autor: AutorPayload =
      co.tipo === "usuario"
        ? { usuarioId: co.id, autorPrincipal: false }
        : { entidadeId: co.id, autorPrincipal: false };
    if (!vistos.has(chaveAutor(autor))) {
      vistos.add(chaveAutor(autor));
      autores.push(autor);
    }
  }
  return autores;
}

/** Campos editáveis do projeto. Só chame com um formulário já validado. */
export function toCampos(form: ProjetoForm): ProjetoCampos {
  const opcional = (texto: string) => texto.trim() || null;
  const data = (texto: string, tipo: "inicio" | "fim") =>
    texto.trim() ? parseMesAno(texto, tipo) : null;
  return {
    titulo: form.titulo.trim(),
    subtitulo: opcional(form.subtitulo),
    textContent: form.textContent,
    urlImagem: form.urlImagem,
    dataInicio: data(form.dataInicio, "inicio"),
    dataFim: data(form.dataFim, "fim"),
    urlRepositorio: opcional(form.urlRepositorio),
    urlDemo: opcional(form.urlDemo),
    urlOutro: opcional(form.urlOutro),
    tags: parseTags(form.tags),
    status: form.status,
  };
}

/** Corpo de criação: como no site, o projeto nasce publicado. */
export function toNovoProjeto(
  form: ProjetoForm,
  usuarioId: string,
  slug: string
): NovoProjetoPayload {
  return {
    ...toCampos(form),
    status: "PUBLICADO",
    slug,
    autores: montarAutores(form.postarComo, usuarioId, form.coAutores),
  };
}

/** Formulário de edição preenchido com o projeto salvo. */
export function formDoProjeto(projeto: Projeto): ProjetoForm {
  const principal = projeto.autores.find(autor => autor.autorPrincipal) ?? projeto.autores[0];
  const coAutores: CoAutor[] = projeto.autores
    .filter(autor => autor !== principal)
    .flatMap((autor): CoAutor[] => {
      if (autor.entidade) {
        return [{ tipo: "entidade", id: autor.entidade.id, nome: autor.entidade.nome }];
      }
      if (autor.usuario) {
        return [{ tipo: "usuario", id: autor.usuario.id, nome: autor.usuario.nome }];
      }
      return [];
    });
  return {
    postarComo: principal?.entidade ? principal.entidade.id : POSTAR_COMO_USUARIO,
    titulo: projeto.titulo,
    subtitulo: projeto.subtitulo ?? "",
    textContent: projeto.textContent ?? "",
    urlImagem: projeto.urlImagem,
    dataInicio: formatMesAno(projeto.dataInicio),
    dataFim: formatMesAno(projeto.dataFim),
    urlRepositorio: projeto.urlRepositorio ?? "",
    urlDemo: projeto.urlDemo ?? "",
    urlOutro: projeto.urlOutro ?? "",
    tags: projeto.tags.join(", "),
    coAutores,
    status: projeto.status ?? "PUBLICADO",
  };
}

/** Autores salvos no formato do corpo de `PUT /projetos/[slug]/autores`. */
export function autoresDoProjeto(autores: readonly AutorProjeto[]): AutorPayload[] {
  return autores.map(autor =>
    autor.entidade
      ? { entidadeId: autor.entidade.id, autorPrincipal: autor.autorPrincipal }
      : { usuarioId: autor.usuario?.id ?? "", autorPrincipal: autor.autorPrincipal }
  );
}

/** Compara listas de autores ignorando a ordem (para só chamar `PUT /autores` se mudou). */
export function mesmosAutores(a: readonly AutorPayload[], b: readonly AutorPayload[]): boolean {
  const chave = (lista: readonly AutorPayload[]) =>
    lista
      .map(autor => `${chaveAutor(autor)}:${autor.autorPrincipal ? 1 : 0}`)
      .sort()
      .join("|");
  return chave(a) === chave(b);
}

/**
 * Mesma regra do `canManageProjeto` da API: administrador da plataforma, qualquer pessoa
 * autora ou administrador da entidade principal (coautoria de entidade não dá edição).
 */
export function podeEditarProjeto(
  usuario: Pick<Usuario, "id" | "papelPlataforma"> | null,
  autores: readonly AutorProjeto[],
  entidadesAdmin: ReadonlySet<string>
): boolean {
  if (!usuario) {
    return false;
  }
  if (usuario.papelPlataforma === "MASTER_ADMIN") {
    return true;
  }
  if (autores.some(autor => autor.usuario?.id === usuario.id)) {
    return true;
  }
  const principal = autores.find(autor => autor.autorPrincipal && autor.entidade)?.entidade;
  return !!principal && entidadesAdmin.has(principal.id);
}
