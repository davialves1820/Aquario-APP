import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { ApiError } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { AuthProvider, useAuth } from "@/lib/auth/auth-provider";
import { tokenStorage } from "@/lib/auth/token-storage";
import { queryClient } from "@/lib/query/query-client";
import { makeToken } from "@/test-utils/jwt";
import type { Usuario } from "@/types/usuario";

jest.mock("@/lib/api/services/auth", () => ({
  authService: { login: jest.fn(), me: jest.fn(), refresh: jest.fn(), deleteAccount: jest.fn() },
}));

const mockedAuth = jest.mocked(authService);

const usuario = { id: "u1", nome: "Maria Silva", email: "maria@ufpb.br" } as Usuario;

function tokenExpiringIn(ms: number): string {
  return makeToken({ exp: (Date.now() + ms) / 1000 });
}

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe("AuthProvider", () => {
  afterEach(() => {
    // Sem isso, os timers de gc das queries mantêm o processo do Jest vivo.
    queryClient.clear();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    await tokenStorage.clear();
  });

  it("atualiza o usuário em memória e no cache do perfil", async () => {
    await tokenStorage.set("salvo");
    mockedAuth.me.mockResolvedValueOnce(usuario);
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));

    const comFoto = { ...usuario, urlFotoPerfil: "https://blob/f.jpg" };
    await act(() => result.current.atualizarUsuario(comFoto));

    expect(result.current.usuario).toEqual(comFoto);
    expect(queryClient.getQueryData(["usuarios", "me", "perfil"])).toEqual(comFoto);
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

  it("renova o token perto de expirar ao restaurar a sessão", async () => {
    await tokenStorage.set(tokenExpiringIn(60 * 60 * 1000));
    mockedAuth.me.mockResolvedValueOnce(usuario);
    mockedAuth.refresh.mockResolvedValueOnce("renovado");

    await renderAuth();

    await waitFor(() => expect(mockedAuth.refresh).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(tokenStorage.get()).resolves.toBe("renovado"));
  });

  it("não renova tokens com validade longa e tolera falha na renovação", async () => {
    await tokenStorage.set(tokenExpiringIn(7 * 24 * 60 * 60 * 1000));
    mockedAuth.me.mockResolvedValueOnce(usuario);
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(mockedAuth.refresh).not.toHaveBeenCalled();

    await tokenStorage.set(tokenExpiringIn(1000));
    mockedAuth.me.mockResolvedValueOnce(usuario);
    mockedAuth.refresh.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));
    const second = await renderAuth();
    await waitFor(() => expect(mockedAuth.refresh).toHaveBeenCalledTimes(1));
    expect(second.result.current.status).toBe("authenticated");
  });

  it("verifica a renovação quando o app volta ao primeiro plano", async () => {
    let listener: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, handler) => {
      listener = handler as (state: AppStateStatus) => void;
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });
    mockedAuth.login.mockResolvedValueOnce(tokenExpiringIn(1000));
    mockedAuth.me.mockResolvedValueOnce(usuario);
    mockedAuth.refresh.mockResolvedValueOnce("renovado");
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    await act(() => result.current.signIn("maria@ufpb.br", "senha"));

    await act(() => {
      listener?.("background");
    });
    expect(mockedAuth.refresh).not.toHaveBeenCalled();
    await act(() => {
      listener?.("active");
    });

    await waitFor(() => expect(mockedAuth.refresh).toHaveBeenCalledTimes(1));
  });

  it("não cria sessão no login sem internet", async () => {
    mockedAuth.login.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    await act(() =>
      expect(result.current.signIn("maria@ufpb.br", "senha")).rejects.toBeInstanceOf(ApiError)
    );

    expect(result.current.status).toBe("unauthenticated");
    await expect(tokenStorage.get()).resolves.toBeNull();
  });

  it("exclui a conta e encerra a sessão", async () => {
    await tokenStorage.set("salvo");
    mockedAuth.me.mockResolvedValueOnce(usuario);
    mockedAuth.deleteAccount.mockResolvedValueOnce({ message: "ok" });
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));

    await act(() => result.current.deleteAccount());

    expect(mockedAuth.deleteAccount).toHaveBeenCalledWith();
    expect(result.current.status).toBe("unauthenticated");
    await expect(tokenStorage.get()).resolves.toBeNull();
  });

  it("mantém a sessão se a exclusão falhar", async () => {
    await tokenStorage.set("salvo");
    mockedAuth.me.mockResolvedValueOnce(usuario);
    mockedAuth.deleteAccount.mockRejectedValueOnce(new ApiError(500, {}));
    const { result } = await renderAuth();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));

    await act(() => expect(result.current.deleteAccount()).rejects.toBeInstanceOf(ApiError));

    expect(result.current.status).toBe("authenticated");
  });

  it("exige o provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useAuth())).rejects.toThrow(/AuthProvider/);
  });
});
