import { api } from "@/lib/api/api-client";
import { vagasService } from "@/lib/api/services/vagas";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

afterEach(() => jest.clearAllMocks());

describe("vagasService", () => {
  it("lista as vagas ativas sem token", async () => {
    jest.mocked(api.get).mockResolvedValueOnce([]);

    await vagasService.list();

    expect(api.get).toHaveBeenCalledWith("/vagas", { auth: false });
  });

  it("busca a vaga pelo id", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({});

    await vagasService.byId("a b");

    expect(api.get).toHaveBeenCalledWith("/vagas/a%20b", { auth: false });
  });
});
