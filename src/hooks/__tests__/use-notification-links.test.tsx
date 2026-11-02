import { renderHook } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";

import { hrefDaNotificacao, useNotificationLinks } from "@/hooks/use-notification-links";
import { mockRouter } from "@/test-utils/expo-router-mock";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("expo-notifications", () => ({
  useLastNotificationResponse: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(),
}));

const resposta = (data: Record<string, unknown>) =>
  ({
    notification: { request: { content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

beforeEach(() => jest.clearAllMocks());

describe("hrefDaNotificacao", () => {
  it("aceita só rotas do app", () => {
    expect(hrefDaNotificacao(resposta({ url: "/vagas/v1" }))).toEqual({
      pathname: "/vagas/[id]",
      params: { id: "v1" },
    });
    expect(hrefDaNotificacao(resposta({ url: "/calendario" }))).toBe("/calendario");
    expect(hrefDaNotificacao(resposta({ url: "https://golpe.example.com" }))).toBeNull();
    expect(hrefDaNotificacao(resposta({ url: 42 }))).toBeNull();
    expect(hrefDaNotificacao(resposta({}))).toBeNull();
    expect(hrefDaNotificacao(null)).toBeNull();
  });
});

describe("useNotificationLinks", () => {
  it("abre a tela da notificação tocada depois do login", async () => {
    jest
      .mocked(Notifications.useLastNotificationResponse)
      .mockReturnValue(resposta({ url: "/projetos/robo" }));

    await renderHook(() => useNotificationLinks(true));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/projetos/[slug]",
      params: { slug: "robo" },
    });
    expect(Notifications.clearLastNotificationResponseAsync).toHaveBeenCalled();
  });

  it("espera a sessão antes de navegar", async () => {
    jest
      .mocked(Notifications.useLastNotificationResponse)
      .mockReturnValue(resposta({ url: "/vagas/v1" }));

    await renderHook(() => useNotificationLinks(false));

    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
