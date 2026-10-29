import { api } from "@/lib/api/api-client";
import { academicoService } from "@/lib/api/services/academico";
import { authService } from "@/lib/api/services/auth";

jest.mock("@/lib/api/api-client", () => ({
  api: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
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

  it("cadastra, recupera senha e reenvia verificação sem token", async () => {
    const data = {
      nome: "Maria",
      email: "m@ufpb.br",
      senha: "12345678",
      centroId: "c",
      cursoId: "k",
    };
    mockedApi.post.mockResolvedValue({ message: "ok" });

    await authService.register(data);
    await authService.forgotPassword("m@ufpb.br");
    await authService.resendVerification("m@ufpb.br");

    expect(mockedApi.post).toHaveBeenCalledWith("/auth/register", data, { auth: false });
    expect(mockedApi.post).toHaveBeenCalledWith(
      "/auth/esqueci-senha",
      { email: "m@ufpb.br" },
      { auth: false }
    );
    expect(mockedApi.post).toHaveBeenCalledWith(
      "/auth/solicitar-reenvio-verificacao",
      { email: "m@ufpb.br" },
      { auth: false }
    );
  });

  it("exclui a própria conta", async () => {
    mockedApi.delete.mockResolvedValueOnce({ message: "ok" });

    await authService.deleteAccount("u1");

    expect(mockedApi.delete).toHaveBeenCalledWith("/usuarios/u1");
  });
});

describe("academicoService", () => {
  it("lista centros e cursos de um centro (rotas públicas)", async () => {
    mockedApi.get.mockResolvedValue([]);

    await academicoService.centros();
    await academicoService.cursos("c1");

    expect(mockedApi.get).toHaveBeenCalledWith("/centros", { auth: false });
    expect(mockedApi.get).toHaveBeenCalledWith("/centros/c1/cursos", { auth: false });
  });
});
