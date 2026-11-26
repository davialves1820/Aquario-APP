import { api } from "@/lib/api/api-client";
import { ApiError } from "@/lib/api/api-error";
import { planejadorService } from "@/lib/api/services/planejador";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));
const get = jest.mocked(api.get);

describe("planejadorService", () => {
  it("lista cursos e consulta a oferta", async () => {
    get.mockResolvedValueOnce({ courses: [{ id: "1" }] }).mockResolvedValueOnce({ offers: [] });

    await expect(planejadorService.cursos()).resolves.toEqual([{ id: "1" }]);
    await planejadorService.ofertas("1626669", "2026.2");

    expect(get).toHaveBeenNthCalledWith(1, "/planejador/ofertas");
    expect(get).toHaveBeenNthCalledWith(2, "/planejador/ofertas?curso=1626669&semestre=2026.2");
  });

  it("busca a grade pelo currículo e devolve null sem grade", async () => {
    get.mockResolvedValueOnce({ curriculoId: "c" }).mockRejectedValueOnce(new ApiError(404, {}));

    await expect(planejadorService.grade("k1", "CC2023")).resolves.toEqual({ curriculoId: "c" });
    await expect(planejadorService.grade("k1", null)).resolves.toBeNull();

    expect(get).toHaveBeenCalledWith("/curriculos/grade?cursoId=k1&codigo=CC2023", { auth: false });
    expect(get).toHaveBeenCalledWith("/curriculos/grade?cursoId=k1", { auth: false });
  });

  it("propaga outros erros da grade", async () => {
    get.mockRejectedValueOnce(new ApiError(500, {}));
    await expect(planejadorService.grade("k1", null)).rejects.toBeInstanceOf(ApiError);
  });

  it("lê os códigos concluídos manualmente", async () => {
    get.mockResolvedValueOnce({
      disciplinaIds: ["d1"],
      disciplinas: [{ code: "CI001", name: "x" }],
    });
    await expect(planejadorService.concluidasManuais()).resolves.toEqual(["CI001"]);
  });
});
