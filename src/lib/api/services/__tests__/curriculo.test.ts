import { api } from "@/lib/api/api-client";
import { curriculoService } from "@/lib/api/services/curriculo";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn(), post: jest.fn() } }));

afterEach(() => jest.clearAllMocks());

describe("curriculoService", () => {
  it("busca a grade ativa do curso sem token", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ disciplinas: [] });

    await curriculoService.grade("k 1");

    expect(api.get).toHaveBeenCalledWith("/curriculos/grade?cursoId=k%201", { auth: false });
  });

  it("busca as disciplinas concluídas", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ disciplinaIds: ["d1"] });

    await expect(curriculoService.concluidas()).resolves.toEqual({ disciplinaIds: ["d1"] });
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/disciplinas");
  });

  it("reduz o snapshot do SIGAA a código e status", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({
      snapshot: {
        payload: {
          identity: { name: "Maria" },
          grades: [{ value: 10 }],
          curriculum: {
            code: "492016 - 2016.2",
            components: [{ code: "CI001", name: "Cálculo I", status: "completed", period: 1 }],
          },
        },
      },
    });

    await expect(curriculoService.sigaa()).resolves.toEqual({
      codigo: "492016 - 2016.2",
      componentes: [{ codigo: "CI001", status: "completed" }],
    });
  });

  it("retorna null sem snapshot do SIGAA", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ snapshot: null });

    await expect(curriculoService.sigaa()).resolves.toBeNull();
  });

  it("envia a marcação com curso e currículo esperados", async () => {
    jest.mocked(api.post).mockResolvedValueOnce({ ok: true });
    const input = {
      disciplinaIds: ["d1"],
      status: "concluida" as const,
      expectedCursoId: "k1",
      expectedCurriculoId: "cur1",
    };

    await curriculoService.marcar(input);

    expect(api.post).toHaveBeenCalledWith("/usuarios/me/disciplinas/marcar", input);
  });
});
