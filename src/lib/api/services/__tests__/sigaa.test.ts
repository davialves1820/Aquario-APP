import { api } from "@/lib/api/api-client";
import { sigaaService } from "@/lib/api/services/sigaa";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

describe("sigaaService", () => {
  it("busca os dados importados pedindo também os prazos das turmas", async () => {
    const response = { connection: null, snapshot: null };
    jest.mocked(api.get).mockResolvedValueOnce(response);

    await expect(sigaaService.dadosAcademicos()).resolves.toBe(response);
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/academico", {
      headers: { "X-Aquario-Sigaa-Deadlines": "1" },
    });
  });
});
