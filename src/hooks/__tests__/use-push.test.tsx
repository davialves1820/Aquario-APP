import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import {
  PushIndisponivelError,
  mensagemDeErroPush,
  usePushPreferencias,
  useSalvarPushPreferencias,
} from "@/hooks/use-push";
import { ApiError } from "@/lib/api/api-error";
import { pushService } from "@/lib/api/services/push";
import { PUSH_TOKEN_KEY, obterTokenPush } from "@/lib/notifications/push";

jest.mock("@/lib/api/services/push", () => ({
  pushService: { get: jest.fn(), register: jest.fn(), remove: jest.fn() },
}));
jest.mock("@/lib/notifications/push", () => ({
  ...jest.requireActual("@/lib/notifications/push"),
  obterTokenPush: jest.fn(),
  plataformaAtual: () => "android",
}));

const service = jest.mocked(pushService);
const token = "ExponentPushToken[abc]";
const ligado = { prazos: true, vagas: false, entidades: false };
const desligado = { prazos: false, vagas: false, entidades: false };
const clients: QueryClient[] = [];

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(async () => {
  clients.splice(0).forEach(client => client.clear());
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe("usePushPreferencias", () => {
  it("começa desligado sem aparelho registrado", async () => {
    const { result } = await renderHook(() => usePushPreferencias(), { wrapper });

    await waitFor(() => expect(result.current.data?.preferencias).toEqual(desligado));
    expect(service.get).not.toHaveBeenCalled();
  });

  it("lê as preferências do aparelho e esquece o token se ele saiu da conta", async () => {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    service.get.mockResolvedValue({ registrado: false, preferencias: desligado });

    const { result } = await renderHook(() => usePushPreferencias(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(service.get).toHaveBeenCalledWith(token);
    await expect(AsyncStorage.getItem(PUSH_TOKEN_KEY)).resolves.toBeNull();
  });
});

describe("useSalvarPushPreferencias", () => {
  it("registra o aparelho ao ligar uma categoria", async () => {
    jest.mocked(obterTokenPush).mockResolvedValue({ ok: true, token });
    service.register.mockResolvedValue({ registrado: true, preferencias: ligado });
    const { result } = await renderHook(() => useSalvarPushPreferencias(), { wrapper });

    await act(() => result.current.mutateAsync(ligado));

    expect(service.register).toHaveBeenCalledWith({
      token,
      plataforma: "android",
      preferencias: ligado,
    });
    await expect(AsyncStorage.getItem(PUSH_TOKEN_KEY)).resolves.toBe(token);
  });

  it("remove o aparelho ao desligar tudo, sem pedir permissão", async () => {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    const { result } = await renderHook(() => useSalvarPushPreferencias(), { wrapper });

    await act(() => result.current.mutateAsync(desligado));

    expect(service.remove).toHaveBeenCalledWith(token);
    expect(obterTokenPush).not.toHaveBeenCalled();
    await expect(AsyncStorage.getItem(PUSH_TOKEN_KEY)).resolves.toBeNull();
  });

  it("explica quando a permissão foi negada", async () => {
    jest.mocked(obterTokenPush).mockResolvedValue({ ok: false, motivo: "sem-permissao" });
    const { result } = await renderHook(() => useSalvarPushPreferencias(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(ligado).catch(() => undefined);
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mensagemDeErroPush(result.current.error)).toMatch(/Permita as notificações/);
    expect(service.register).not.toHaveBeenCalled();
  });
});

describe("mensagemDeErroPush", () => {
  it("traduz erros para o usuário", () => {
    expect(mensagemDeErroPush(new PushIndisponivelError("x"))).toBe("x");
    expect(mensagemDeErroPush(new ApiError(0, {}))).toMatch(/Sem conexão/);
    expect(mensagemDeErroPush(new ApiError(500, {}))).toMatch(/Não foi possível/);
  });
});
