import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import { pushService } from "@/lib/api/services/push";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import {
  PUSH_TOKEN_KEY,
  desregistrarAparelho,
  getProjectId,
  obterTokenPush,
  pushDisponivel,
} from "@/lib/notifications/push";

const mockConstants: { easConfig: { projectId?: string } | null; expoConfig: unknown } = {
  easConfig: { projectId: "projeto-eas" },
  expoConfig: {},
};
jest.mock("expo-constants", () => ({
  __esModule: true,
  // Getters: o módulo é importado antes de `mockConstants` ser inicializado.
  default: {
    get easConfig() {
      return mockConstants.easConfig;
    },
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));
jest.mock("expo-notifications", () => ({ getExpoPushTokenAsync: jest.fn() }));
jest.mock("@/lib/notifications/permissions", () => ({ requestNotificationPermission: jest.fn() }));
jest.mock("@/lib/api/services/push", () => ({ pushService: { remove: jest.fn() } }));

const permission = jest.mocked(requestNotificationPermission);
const getToken = jest.mocked(Notifications.getExpoPushTokenAsync);

beforeEach(() => {
  jest.clearAllMocks();
  mockConstants.easConfig = { projectId: "projeto-eas" };
  mockConstants.expoConfig = {};
});

afterEach(() => AsyncStorage.clear());

describe("projectId", () => {
  it("vem do EAS ou do extra do app.json", () => {
    expect(getProjectId()).toBe("projeto-eas");
    mockConstants.easConfig = null;
    mockConstants.expoConfig = { extra: { eas: { projectId: "do-app-json" } } };
    expect(getProjectId()).toBe("do-app-json");
    mockConstants.expoConfig = {};
    expect(getProjectId()).toBeNull();
    expect(pushDisponivel()).toBe(false);
  });
});

describe("obterTokenPush", () => {
  it("só pede a permissão quando há projectId e devolve o token", async () => {
    permission.mockResolvedValue(true);
    getToken.mockResolvedValue({ type: "expo", data: "ExponentPushToken[abc]" });

    await expect(obterTokenPush()).resolves.toEqual({ ok: true, token: "ExponentPushToken[abc]" });
    expect(getToken).toHaveBeenCalledWith({ projectId: "projeto-eas" });
  });

  it("não pede permissão em build sem push", async () => {
    mockConstants.easConfig = null;

    await expect(obterTokenPush()).resolves.toEqual({ ok: false, motivo: "indisponivel" });
    expect(permission).not.toHaveBeenCalled();
  });

  it("respeita a recusa da permissão", async () => {
    permission.mockResolvedValue(false);

    await expect(obterTokenPush()).resolves.toEqual({ ok: false, motivo: "sem-permissao" });
    expect(getToken).not.toHaveBeenCalled();
  });

  it("trata falha do Expo ao emitir o token", async () => {
    permission.mockResolvedValue(true);
    getToken.mockRejectedValue(new Error("FCM não configurado"));

    await expect(obterTokenPush()).resolves.toEqual({ ok: false, motivo: "indisponivel" });
  });
});

describe("desregistrarAparelho", () => {
  it("remove o aparelho da conta e esquece o token", async () => {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, "ExponentPushToken[abc]");

    await desregistrarAparelho();

    expect(pushService.remove).toHaveBeenCalledWith("ExponentPushToken[abc]");
    await expect(AsyncStorage.getItem(PUSH_TOKEN_KEY)).resolves.toBeNull();
  });

  it("segue o logout mesmo sem rede", async () => {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, "ExponentPushToken[abc]");
    jest.mocked(pushService.remove).mockRejectedValueOnce(new Error("offline"));

    await expect(desregistrarAparelho()).resolves.toBeUndefined();
    await expect(AsyncStorage.getItem(PUSH_TOKEN_KEY)).resolves.toBeNull();
  });

  it("não chama a API se o aparelho nunca foi registrado", async () => {
    await desregistrarAparelho();
    expect(pushService.remove).not.toHaveBeenCalled();
  });
});
