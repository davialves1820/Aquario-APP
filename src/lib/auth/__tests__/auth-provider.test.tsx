import { act, renderHook, waitFor } from "@testing-library/react-native";

import { ApiError } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { AuthProvider, useAuth } from "@/lib/auth/auth-provider";
import { tokenStorage } from "@/lib/auth/token-storage";
import type { Usuario } from "@/types/usuario";

jest.mock("@/lib/api/services/auth", () => ({
  authService: { login: jest.fn(), me: jest.fn(), refresh: jest.fn() },
}));

const mockedAuth = jest.mocked(authService);

const usuario = { id: "u1", nome: "Maria Silva", email: "maria@ufpb.br" } as Usuario;

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe("AuthProvider", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await tokenStorage.clear();
  });

  it("inicia sem sessão quando não há token salvo", async () => {
    const { result } = await renderAuth();

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    expect(mockedAuth.me).not.toHaveBeenCalled();
  });

  it("restaura a sessão a partir do token salvo", async () => {
    await tokenStorage.set("salvo");
    mockedAuth.me.mockResolvedValueOnce(usuario);

    const { result } = await renderAuth();

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.usuario).toEqual(usuario);
  });

  it("descarta token expirado", async () => {
    await tokenStorage.set("expirado");
    mockedAuth.me.mockRejectedValueOnce(new ApiError(401, {}));

    const { result } = await renderAuth();

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    await expect(tokenStorage.get()).resolves.toBeNull();
  });

  it("mantém a sessão offline quando a API está inacessível", async () => {
    await tokenStorage.set("salvo");
    mockedAuth.me.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));

    const { result } = await renderAuth();

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    await expect(tokenStorage.get()).resolves.toBe("salvo");
  });

  it("faz login e logout", async () => {
    mockedAuth.login.mockResolvedValueOnce("novo");
    mockedAuth.me.mockResolvedValueOnce(usuario);
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    await act(() => result.current.signIn("maria@ufpb.br", "senha"));

    expect(result.current.status).toBe("authenticated");
    await expect(tokenStorage.get()).resolves.toBe("novo");

    await act(() => result.current.signOut());

    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.usuario).toBeNull();
    await expect(tokenStorage.get()).resolves.toBeNull();
  });

  it("exige o provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useAuth())).rejects.toThrow(/AuthProvider/);
  });
});
