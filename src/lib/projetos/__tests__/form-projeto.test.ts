import {
  PROJETO_VAZIO,
  POSTAR_COMO_USUARIO,
  autoresDoProjeto,
  formDoProjeto,
  formatMesAno,
  gerarSlug,
  mesmosAutores,
  montarAutores,
  parseMesAno,
  parseTags,
  podeEditarProjeto,
  toCampos,
  toNovoProjeto,
  validarProjeto,
  type ProjetoForm,
} from "@/lib/projetos/form-projeto";
import { makeProjeto } from "@/test-utils/entidades";
import type { AutorProjeto } from "@/types/projeto";

const pessoa = (id: string, principal = false): AutorProjeto => ({
  id: `a-${id}`,
  autorPrincipal: principal,
  usuario: { id, nome: `Pessoa ${id}`, slug: id, urlFotoPerfil: null },
  entidade: null,
});
const entidade = (id: string, principal = false): AutorProjeto => ({
  id: `a-${id}`,
  autorPrincipal: principal,
  usuario: null,
  entidade: { id, nome: `Entidade ${id}`, slug: id, tipo: "LABORATORIO", urlFoto: null },
});

const valido: ProjetoForm = {
  ...PROJETO_VAZIO,
  titulo: "  Classificador de Imagens  ",
  subtitulo: " Visão computacional ",
  textContent: "Texto **em** markdown",
  dataInicio: "03/2026",
  dataFim: "02/2027",
  urlRepositorio: " https://github.com/x/y ",
  tags: "IA, visão, ia,  ",
};

describe("helpers", () => {
  it("gera o slug como o site", () => {
    expect(gerarSlug("Ação & Reação: Robôs!", () => 0.5)).toBe("acao-reacao-robos-80000000");
    expect(gerarSlug("!!!", () => 0.123456789)).toBe("1f9add37");
  });

  it("converte MM/AAAA para o primeiro ou o último dia do mês", () => {
    expect(parseMesAno("02/2028", "inicio")).toBe("2028-02-01");
    expect(parseMesAno("02/2028", "fim")).toBe("2028-02-29");
    expect(parseMesAno("13/2026", "inicio")).toBeNull();
    expect(parseMesAno("3/2026", "inicio")).toBeNull();
  });

  it("formata datas da API como MM/AAAA", () => {
    expect(formatMesAno("2026-03-01T00:00:00.000Z")).toBe("03/2026");
    expect(formatMesAno(null)).toBe("");
  });

  it("normaliza as tags como a API", () => {
    expect(parseTags(" IA, visão,ia,, ")).toEqual(["ia", "visão"]);
  });
});

describe("validarProjeto", () => {
  it("aceita um formulário completo", () => {
    expect(validarProjeto(valido)).toEqual({});
  });

  it("exige o título", () => {
    expect(validarProjeto(PROJETO_VAZIO)).toEqual({ titulo: "O título do projeto é obrigatório." });
  });

  it("recusa links que não são http(s), datas inválidas e fim antes do início", () => {
    const erros = validarProjeto({
      ...valido,
      urlDemo: "javascript:alert(1)",
      urlOutro: "site.com",
      dataInicio: "05/2026",
      dataFim: "04/2026",
    });
    expect(erros).toEqual({
      urlDemo: "Use um link completo, começando com https://.",
      urlOutro: "Use um link completo, começando com https://.",
      dataFim: "O fim deve ser depois do início.",
    });
    expect(validarProjeto({ ...valido, dataInicio: "2026-03" }).dataInicio).toBe(
      "Use o formato MM/AAAA."
    );
    expect(validarProjeto({ ...valido, dataFim: "00/2026" }).dataFim).toBe(
      "Use o formato MM/AAAA."
    );
  });

  it("respeita os limites da API", () => {
    const erros = validarProjeto({
      ...valido,
      titulo: "x".repeat(256),
      subtitulo: "x".repeat(501),
      textContent: "x".repeat(50001),
      tags: "x".repeat(51),
    });
    expect(Object.keys(erros).sort()).toEqual(["subtitulo", "tags", "textContent", "titulo"]);
  });
});

describe("autores", () => {
  it("põe o principal primeiro e não repete coautores", () => {
    expect(
      montarAutores("e1", "u1", [
        { tipo: "entidade", id: "e1", nome: "E1" },
        { tipo: "usuario", id: "u1", nome: "Eu" },
        { tipo: "usuario", id: "u2", nome: "U2" },
        { tipo: "usuario", id: "u2", nome: "U2" },
      ])
    ).toEqual([
      { entidadeId: "e1", autorPrincipal: true },
      { usuarioId: "u1", autorPrincipal: false },
      { usuarioId: "u2", autorPrincipal: false },
    ]);
    expect(montarAutores(POSTAR_COMO_USUARIO, "u1", [])).toEqual([
      { usuarioId: "u1", autorPrincipal: true },
    ]);
  });

  it("compara listas de autores sem depender da ordem", () => {
    const salvos = autoresDoProjeto([pessoa("u1", true), entidade("e1")]);
    expect(salvos).toEqual([
      { usuarioId: "u1", autorPrincipal: true },
      { entidadeId: "e1", autorPrincipal: false },
    ]);
    expect(mesmosAutores(salvos, [...salvos].reverse())).toBe(true);
    expect(
      mesmosAutores(salvos, [
        { usuarioId: "u1", autorPrincipal: false },
        { entidadeId: "e1", autorPrincipal: true },
      ])
    ).toBe(false);
  });
});

describe("payloads", () => {
  it("cria publicado, com o slug e os autores", () => {
    expect(toNovoProjeto({ ...valido, status: "RASCUNHO" }, "u1", "slug-1")).toEqual({
      titulo: "Classificador de Imagens",
      subtitulo: "Visão computacional",
      textContent: "Texto **em** markdown",
      urlImagem: null,
      dataInicio: "2026-03-01",
      dataFim: "2027-02-28",
      urlRepositorio: "https://github.com/x/y",
      urlDemo: null,
      urlOutro: null,
      tags: ["ia", "visão"],
      status: "PUBLICADO",
      slug: "slug-1",
      autores: [{ usuarioId: "u1", autorPrincipal: true }],
    });
  });

  it("limpa as datas vazias na edição", () => {
    expect(toCampos({ ...valido, dataInicio: "", dataFim: " " })).toEqual(
      expect.objectContaining({ dataInicio: null, dataFim: null })
    );
  });

  it("preenche o formulário de edição a partir do projeto", () => {
    const projeto = makeProjeto({
      tags: ["ia", "robótica"],
      dataInicio: "2026-03-01T00:00:00.000Z",
      dataFim: null,
      status: "RASCUNHO",
      urlImagem: "/uploads/projetos/capa.jpg",
      autores: [pessoa("u2"), entidade("e1", true)],
    });
    expect(formDoProjeto(projeto)).toEqual(
      expect.objectContaining({
        postarComo: "e1",
        tags: "ia, robótica",
        dataInicio: "03/2026",
        dataFim: "",
        status: "RASCUNHO",
        urlImagem: "/uploads/projetos/capa.jpg",
        coAutores: [{ tipo: "usuario", id: "u2", nome: "Pessoa u2" }],
      })
    );
    expect(formDoProjeto(makeProjeto({ autores: [pessoa("u1", true)] })).postarComo).toBe(
      POSTAR_COMO_USUARIO
    );
  });
});

describe("podeEditarProjeto", () => {
  const usuario = { id: "u1", papelPlataforma: "USER" as const };

  it("segue a regra da API", () => {
    const admins = new Set(["e1"]);
    expect(podeEditarProjeto(usuario, [pessoa("u1")], new Set())).toBe(true);
    expect(podeEditarProjeto(usuario, [entidade("e1", true)], admins)).toBe(true);
    // Coautoria de entidade não dá edição.
    expect(podeEditarProjeto(usuario, [entidade("e2", true), entidade("e1")], admins)).toBe(false);
    expect(podeEditarProjeto(usuario, [pessoa("u2", true)], admins)).toBe(false);
    expect(
      podeEditarProjeto(
        { id: "x", papelPlataforma: "MASTER_ADMIN" },
        [pessoa("u2", true)],
        new Set()
      )
    ).toBe(true);
    expect(podeEditarProjeto(null, [pessoa("u1")], new Set())).toBe(false);
  });
});
