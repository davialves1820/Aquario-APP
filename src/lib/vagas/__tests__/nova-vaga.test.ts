import {
  FORM_VAZIO,
  entidadesGerenciaveis,
  hojeIso,
  linhas,
  parseData,
  toPayload,
  validarVaga,
  type NovaVagaForm,
} from "@/lib/vagas/nova-vaga";
import { makeVinculo } from "@/test-utils/perfil";

const agora = new Date(2026, 10, 26, 15, 0); // 26/11/2026, horário local

const valido: NovaVagaForm = {
  ...FORM_VAZIO,
  entidadeId: "e1",
  titulo: "  Estágio em dados  ",
  tipoVaga: "ESTAGIO",
  areas: ["Dados"],
  linkInscricao: " https://forms.example.com/x ",
  dataFinalizacao: "15/12/2026",
  descricao: "Análise de dados do CI.",
  responsabilidades: "Limpar dados\n\n  Montar painéis  \n",
};

describe("entidadesGerenciaveis", () => {
  const todas = [
    { id: "e2", nome: "TRIL" },
    { id: "e1", nome: "ARIA" },
  ];

  it("lista só os vínculos atuais de ADMIN, sem repetir e em ordem alfabética", () => {
    const vinculos = [
      makeVinculo({
        id: "a",
        papel: "ADMIN",
        entidade: { ...makeVinculo().entidade, id: "e2", nome: "TRIL" },
      }),
      makeVinculo({ id: "b", papel: "ADMIN" }),
      makeVinculo({ id: "c", papel: "ADMIN" }),
      makeVinculo({
        id: "d",
        papel: "MEMBRO",
        entidade: { ...makeVinculo().entidade, id: "e3", nome: "LUMO" },
      }),
      makeVinculo({
        id: "e",
        papel: "ADMIN",
        endedAt: "2025-12-01T00:00:00.000Z",
        entidade: { ...makeVinculo().entidade, id: "e4", nome: "Antiga" },
      }),
    ];
    expect(entidadesGerenciaveis({ papelPlataforma: "USER" }, vinculos, todas)).toEqual([
      { id: "e1", nome: "ARIA" },
      { id: "e2", nome: "TRIL" },
    ]);
  });

  it("dá todas as entidades ao administrador da plataforma", () => {
    expect(entidadesGerenciaveis({ papelPlataforma: "MASTER_ADMIN" }, [], todas)).toEqual([
      { id: "e1", nome: "ARIA" },
      { id: "e2", nome: "TRIL" },
    ]);
  });

  it("não dá nada sem usuário", () => {
    expect(entidadesGerenciaveis(null, [makeVinculo({ papel: "ADMIN" })], todas)).toEqual([]);
  });
});

describe("helpers", () => {
  it("separa linhas não vazias", () => {
    expect(linhas(" a \r\n\nb\n  ")).toEqual(["a", "b"]);
  });

  it("converte e valida datas DD/MM/AAAA", () => {
    expect(parseData("05/01/2027")).toBe("2027-01-05");
    expect(parseData("31/02/2027")).toBeNull();
    expect(parseData("2027-01-05")).toBeNull();
    expect(parseData("5/1/2027")).toBeNull();
  });

  it("usa o dia do calendário local", () => {
    expect(hojeIso(agora)).toBe("2026-11-26");
  });
});

describe("validarVaga", () => {
  it("aceita um formulário completo", () => {
    expect(validarVaga(valido, agora)).toEqual({});
  });

  it("aponta os campos obrigatórios vazios", () => {
    expect(validarVaga(FORM_VAZIO, agora)).toEqual({
      entidadeId: "Escolha a entidade que publica a vaga.",
      titulo: "Informe o título da vaga.",
      tipoVaga: "Escolha o tipo de vaga.",
      linkInscricao: "Informe o link para inscrição.",
      dataFinalizacao: "Informe até quando a vaga fica aberta.",
      descricao: "Descreva a vaga.",
    });
  });

  it("aceita hoje e recusa datas passadas ou inválidas", () => {
    expect(validarVaga({ ...valido, dataFinalizacao: "26/11/2026" }, agora)).toEqual({});
    expect(validarVaga({ ...valido, dataFinalizacao: "25/11/2026" }, agora).dataFinalizacao).toBe(
      "A data de finalização deve ser futura."
    );
    expect(validarVaga({ ...valido, dataFinalizacao: "32/12/2026" }, agora).dataFinalizacao).toBe(
      "Use o formato DD/MM/AAAA."
    );
  });

  it("exige link http(s) completo", () => {
    for (const link of ["forms.example.com", "ftp://x.com", "javascript:alert(1)"]) {
      expect(validarVaga({ ...valido, linkInscricao: link }, agora).linkInscricao).toBe(
        "Use um link completo, começando com https://."
      );
    }
  });

  it("respeita os limites da API", () => {
    const erros = validarVaga(
      {
        ...valido,
        titulo: "x".repeat(201),
        salario: "x".repeat(101),
        sobreEmpresa: "x".repeat(5001),
        informacoesAdicionais: "x".repeat(5001),
        descricao: "x".repeat(10001),
        requisitos: Array.from({ length: 31 }, (_, i) => `r${i}`).join("\n"),
        etapasProcesso: "x".repeat(501),
      },
      agora
    );
    expect(Object.keys(erros).sort()).toEqual([
      "descricao",
      "etapasProcesso",
      "informacoesAdicionais",
      "requisitos",
      "salario",
      "sobreEmpresa",
      "titulo",
    ]);
    expect(erros.requisitos).toBe("Requisitos: no máximo 30 itens (um por linha).");
    expect(erros.etapasProcesso).toBe("Etapas: cada item pode ter até 500 caracteres.");
  });
});

describe("toPayload", () => {
  it("monta o corpo como o site", () => {
    expect(toPayload(valido)).toEqual({
      entidadeId: "e1",
      titulo: "Estágio em dados",
      descricao: "Análise de dados do CI.",
      tipoVaga: "ESTAGIO",
      areas: ["Dados"],
      linkInscricao: "https://forms.example.com/x",
      dataFinalizacao: "2026-12-15T00:00:00.000Z",
      salario: null,
      sobreEmpresa: null,
      responsabilidades: ["Limpar dados", "Montar painéis"],
      requisitos: [],
      etapasProcesso: [],
      informacoesAdicionais: null,
    });
  });

  it("recusa formulário inválido", () => {
    expect(() => toPayload(FORM_VAZIO)).toThrow("Formulário de vaga inválido.");
  });
});
