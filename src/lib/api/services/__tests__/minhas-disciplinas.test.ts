import { api } from "@/lib/api/api-client";
import { minhasDisciplinasService } from "@/lib/api/services/minhas-disciplinas";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

describe("minhasDisciplinasService", () => {
  it("busca as disciplinas do semestre ativo", async () => {
    const response = { semestreLetivoId: "s1", disciplinas: [] };
    jest.mocked(api.get).mockResolvedValueOnce(response);

    await expect(minhasDisciplinasService.doSemestreAtivo()).resolves.toBe(response);
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/semestres/ativo/disciplinas");
  });
});
