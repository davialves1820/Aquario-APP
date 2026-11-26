import { api } from "@/lib/api/api-client";
import { entidadesService } from "@/lib/api/services/entidades";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

afterEach(() => jest.clearAllMocks());

describe("entidadesService", () => {
  it("lista entidades sem token", async () => {
    jest.mocked(api.get).mockResolvedValueOnce([]);

    await entidadesService.list();

    expect(api.get).toHaveBeenCalledWith("/entidades", { auth: false });
  });

  it("busca a entidade pelo slug", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({});

    await entidadesService.bySlug("liga de ia");

    expect(api.get).toHaveBeenCalledWith("/entidades/slug/liga%20de%20ia", { auth: false });
  });

  it("busca os projetos publicados da entidade no limite da API", async () => {
    const projetos = [{ id: "p1" }];
    jest.mocked(api.get).mockResolvedValueOnce({ projetos, pagination: {} });

    await expect(entidadesService.projetos("e1")).resolves.toBe(projetos);
    expect(api.get).toHaveBeenCalledWith("/projetos?entidadeId=e1&limit=100", { auth: false });
  });

  it("busca o projeto pelo slug com o token (autores veem rascunhos)", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({});

    await entidadesService.projeto("classificador");

    expect(api.get).toHaveBeenCalledWith("/projetos/classificador");
  });
});
