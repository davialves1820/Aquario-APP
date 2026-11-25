import {
  formatarMesAno,
  parseMesAno,
  periodoVinculo,
  rotuloVinculo,
  separarVinculos,
  vinculoAtual,
} from "@/lib/perfil/vinculos";
import { makeVinculo } from "@/test-utils/perfil";

const agora = new Date("2026-11-25T12:00:00Z");

describe("parseMesAno", () => {
  it("converte MM/AAAA para o primeiro dia do mês", () => {
    expect(parseMesAno("3/2025")).toBe("2025-03-01");
    expect(parseMesAno(" 12/2024 ")).toBe("2024-12-01");
  });

  it("rejeita formatos e valores inválidos", () => {
    expect(parseMesAno("13/2025")).toBeNull();
    expect(parseMesAno("00/2025")).toBeNull();
    expect(parseMesAno("2025-03")).toBeNull();
    expect(parseMesAno("03/1900")).toBeNull();
  });
});

describe("período e rótulo", () => {
  it("formata mês e ano", () => {
    expect(formatarMesAno("2025-03-01T00:00:00.000Z")).toBe("mar 2025");
  });

  it("mostra atual ou a data de fim", () => {
    expect(periodoVinculo(makeVinculo())).toBe("mar 2025 – atual");
    expect(periodoVinculo(makeVinculo({ endedAt: "2025-12-10T00:00:00.000Z" }))).toBe(
      "mar 2025 – dez 2025"
    );
  });

  it("usa o cargo, depois o papel", () => {
    expect(rotuloVinculo(makeVinculo({ cargo: { id: "c", nome: "Diretora" } }))).toBe("Diretora");
    expect(rotuloVinculo(makeVinculo({ papel: "ADMIN" }))).toBe("Administração");
    expect(rotuloVinculo(makeVinculo())).toBe("Membro");
  });
});

describe("separarVinculos", () => {
  it("separa atuais (sem fim ou com fim futuro) de anteriores, mais recentes primeiro", () => {
    const antigo = makeVinculo({
      id: "a",
      startedAt: "2023-01-01T00:00:00Z",
      endedAt: "2024-01-01T00:00:00Z",
    });
    const atual = makeVinculo({ id: "b", startedAt: "2025-01-01T00:00:00Z" });
    const futuro = makeVinculo({
      id: "c",
      startedAt: "2026-01-01T00:00:00Z",
      endedAt: "2027-01-01T00:00:00Z",
    });

    const { atuais, anteriores } = separarVinculos([antigo, atual, futuro], agora);

    expect(atuais.map(v => v.id)).toEqual(["c", "b"]);
    expect(anteriores.map(v => v.id)).toEqual(["a"]);
    expect(vinculoAtual(antigo, agora)).toBe(false);
  });
});
