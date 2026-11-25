import { api } from "@/lib/api/api-client";
import { projetosService } from "@/lib/api/services/projetos";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

describe("projetosService", () => {
  beforeEach(() => jest.mocked(api.get).mockResolvedValue({ projetos: [], pagination: {} }));

  it("busca uma página do catálogo sem token", async () => {
    await projetosService.catalogo({ page: 2, limit: 20, orderBy: "titulo", order: "asc" });

    expect(api.get).toHaveBeenCalledWith("/projetos?page=2&limit=20&orderBy=titulo&order=asc", {
      auth: false,
    });
  });

  it("inclui busca e tipo quando informados", async () => {
    await projetosService.catalogo({
      page: 1,
      limit: 20,
      orderBy: "dataInicio",
      order: "desc",
      search: "visão computacional",
      tipoEntidade: "LABORATORIO",
    });

    expect(api.get).toHaveBeenCalledWith(
      "/projetos?page=1&limit=20&orderBy=dataInicio&order=desc&search=vis%C3%A3o+computacional&tipoEntidade=LABORATORIO",
      { auth: false }
    );
  });
});
