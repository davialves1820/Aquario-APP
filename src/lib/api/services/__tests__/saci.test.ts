import { parseSaciAlocacao, saciService } from "@/lib/api/services/saci";
import type { SaciCenterResponse } from "@/types/saci";

const payload: SaciCenterResponse = {
  sigla: "ci",
  status: "published",
  description: "Oferta 2026.2",
  solution: {
    solution: [
      {
        bloco: "CI",
        nome: "106",
        classes: [{ id: 1, codigo: "CI001", turma: "01", horario: "35T23" }],
      },
    ],
  },
};

describe("parseSaciAlocacao", () => {
  it("achata as salas em turmas e extrai o semestre", () => {
    expect(parseSaciAlocacao(payload, "CI")).toEqual({
      semestre: "2026.2",
      turmas: [
        {
          id: 1,
          codigo: "CI001",
          nome: "",
          turma: "01",
          docente: "",
          horario: "35T23",
          bloco: "CI",
          sala: "106",
        },
      ],
    });
  });

  it("mantém o nome da disciplina e o docente, sem espaços sobrando", () => {
    const comNomes: SaciCenterResponse = {
      ...payload,
      solution: {
        solution: [
          {
            bloco: "CI",
            nome: "106",
            classes: [
              {
                id: 2,
                codigo: "CI002",
                nome: " Cálculo I ",
                turma: "02",
                docente: "Ana Souza ",
                horario: "24M12",
              },
            ],
          },
        ],
      },
    };

    expect(parseSaciAlocacao(comNomes, "CI").turmas[0]).toMatchObject({
      nome: "Cálculo I",
      docente: "Ana Souza",
    });
  });

  it.each([
    ["outro centro", { ...payload, sigla: "CCEN" }],
    ["não publicada", { ...payload, status: "draft" }],
    ["sem solução", { ...payload, solution: undefined }],
  ])("rejeita oferta %s", (_name, data) => {
    expect(() => parseSaciAlocacao(data as unknown as SaciCenterResponse, "CI")).toThrow();
  });
});

describe("saciService.getAlocacao", () => {
  afterEach(() => jest.restoreAllMocks());

  it("busca a oferta do centro sem enviar token", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(payload) } as Response);

    const result = await saciService.getAlocacao("CI");

    expect(result.turmas).toHaveLength(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://sa.ci.ufpb.br/api/paas/center?id=CI");
    expect(JSON.stringify(fetchMock.mock.calls[0]?.[1])).not.toMatch(/authorization/i);
  });

  it("lança quando o SACI responde com erro", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce({ ok: false, status: 503 } as Response);
    await expect(saciService.getAlocacao("CI")).rejects.toThrow("503");
  });
});
