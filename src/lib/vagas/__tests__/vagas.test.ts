import {
  filterVagas,
  isEncerrada,
  prazoLabel,
  shareMessage,
  tiposPresentes,
} from "@/lib/vagas/vagas";
import { makeVaga } from "@/test-utils/vagas";

const now = new Date(2026, 10, 10, 12, 0);
const vagas = [
  makeVaga({ id: "lab", dataFinalizacao: new Date(2026, 10, 20).toISOString() }),
  makeVaga({
    id: "empresa",
    tipoVaga: "CLT",
    dataFinalizacao: new Date(2026, 10, 15).toISOString(),
    entidade: { id: "e2", nome: "Dhauz", tipo: "EMPRESA" },
  }),
  makeVaga({
    id: "ca",
    tipoVaga: "VOLUNTARIO",
    dataFinalizacao: new Date(2026, 10, 30).toISOString(),
    entidade: { id: "e3", nome: "CA de CC", tipo: "CENTRO_ACADEMICO" },
  }),
  makeVaga({ id: "vencida", dataFinalizacao: new Date(2026, 10, 9).toISOString() }),
];

describe("filterVagas", () => {
  it("esconde encerradas e ordena pelo prazo mais próximo", () => {
    expect(filterVagas(vagas, { tipo: null, categoria: null }, now).map(v => v.id)).toEqual([
      "empresa",
      "lab",
      "ca",
    ]);
  });

  it("filtra por tipo e pela categoria da entidade, como o site", () => {
    expect(filterVagas(vagas, { tipo: "CLT", categoria: null }, now).map(v => v.id)).toEqual([
      "empresa",
    ]);
    expect(filterVagas(vagas, { tipo: null, categoria: "externo" }, now).map(v => v.id)).toEqual([
      "empresa",
    ]);
    expect(filterVagas(vagas, { tipo: null, categoria: "ufpb" }, now).map(v => v.id)).toEqual([
      "ca",
    ]);
    expect(filterVagas(vagas, { tipo: "CLT", categoria: "ufpb" }, now)).toEqual([]);
  });

  it("lista os tipos presentes na ordem dos rótulos", () => {
    expect(tiposPresentes(vagas)).toEqual(["ESTAGIO", "VOLUNTARIO", "CLT"]);
  });
});

describe("prazo", () => {
  it("considera a flag do detalhe e a data", () => {
    expect(isEncerrada(makeVaga({ expirada: true }), now)).toBe(true);
    expect(
      isEncerrada(makeVaga({ dataFinalizacao: new Date(2026, 10, 9).toISOString() }), now)
    ).toBe(true);
    expect(
      isEncerrada(makeVaga({ dataFinalizacao: new Date(2026, 10, 11).toISOString() }), now)
    ).toBe(false);
  });

  it("descreve quanto falta em dias de calendário", () => {
    expect(prazoLabel(new Date(2026, 10, 10, 23, 59).toISOString(), now)).toBe("Encerra hoje");
    expect(prazoLabel(new Date(2026, 10, 11, 8).toISOString(), now)).toBe("Encerra amanhã");
    expect(prazoLabel(new Date(2026, 10, 20, 23).toISOString(), now)).toBe(
      "Encerra em 10 dias (até 20/11/2026)"
    );
    expect(prazoLabel(new Date(2026, 10, 9).toISOString(), now)).toBe(
      "Inscrições encerradas em 09/11/2026"
    );
  });
});

describe("compartilhar", () => {
  it("usa o link do site, que abre para quem não tem o app", () => {
    expect(shareMessage(makeVaga())).toBe(
      "Estágio em Desenvolvimento Web · ARIA\nhttps://www.aquarioufpb.com/vagas/v1"
    );
  });
});
