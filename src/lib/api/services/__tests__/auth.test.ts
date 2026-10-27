import { api } from "@/lib/api/api-client";
import { authService } from "@/lib/api/services/auth";

jest.mock("@/lib/api/api-client", () => ({
  api: { get: jest.fn(), post: jest.fn() },
}));

const mockedApi = jest.mocked(api);

describe("authService", () => {
  it("faz login sem enviar token e retorna o JWT", async () => {
    mockedApi.post.mockResolvedValueOnce({ token: "novo" });

    await expect(authService.login("a@ufpb.br", "senha")).resolves.toBe("novo");
    expect(mockedApi.post).toHaveBeenCalledWith(
      "/auth/login",
      { email: "a@ufpb.br", senha: "senha" },
      { auth: false }
    );
  });

  it("renova o token", async () => {
    mockedApi.post.mockResolvedValueOnce({ token: "renovado" });

    await expect(authService.refresh()).resolves.toBe("renovado");
    expect(mockedApi.post).toHaveBeenCalledWith("/auth/refresh");
  });

  it("busca o usuário autenticado", async () => {
    mockedApi.get.mockResolvedValueOnce({ id: "1" });

    await expect(authService.me()).resolves.toEqual({ id: "1" });
    expect(mockedApi.get).toHaveBeenCalledWith("/auth/me");
  });
});
