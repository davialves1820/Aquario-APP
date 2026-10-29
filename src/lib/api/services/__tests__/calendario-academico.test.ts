import { api } from "@/lib/api/api-client";
import { calendarioAcademicoService } from "@/lib/api/services/calendario-academico";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

describe("calendarioAcademicoService", () => {
  it("lista os semestres", async () => {
    jest.mocked(api.get).mockResolvedValueOnce([]);

    await expect(calendarioAcademicoService.listarSemestres()).resolves.toEqual([]);
    expect(api.get).toHaveBeenCalledWith("/calendario-academico");
  });

  it("busca um semestre com os eventos", async () => {
    const semestre = { id: "s1", eventos: [] };
    jest.mocked(api.get).mockResolvedValueOnce(semestre);

    await expect(calendarioAcademicoService.buscarSemestre("s1")).resolves.toBe(semestre);
    expect(api.get).toHaveBeenCalledWith("/calendario-academico/s1");
  });
});
