import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { Alert, Linking } from "react-native";

import ExcluirContaScreen from "@/app/excluir-conta";
import OnboardingScreen from "@/app/onboarding";
import PerfilScreen from "@/app/(tabs)/perfil";
import { ApiError } from "@/lib/api/api-error";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import { mockRouter } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";
import type { Usuario } from "@/types/usuario";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));

const mockDeleteAccount = jest.fn();
const mockSignOut = jest.fn();
const usuario = {
  nome: "Maria Silva",
  email: "maria@ci.ufpb.br",
  curso: { id: "k1", nome: "Ciência da Computação" },
  centro: { id: "c1", nome: "Centro de Informática", sigla: "CI" },
} as Usuario;

jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario, deleteAccount: mockDeleteAccount, signOut: mockSignOut }),
}));

jest.mock("@/lib/notifications/permissions", () => ({
  requestNotificationPermission: jest.fn(),
}));

const mockComplete = jest.fn();
jest.mock("@/lib/onboarding/onboarding-provider", () => ({
  useOnboarding: () => ({ status: "pending", complete: mockComplete }),
}));

/** Simula o toque em "Excluir" no diálogo de confirmação. */
function confirmAlert() {
  jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    buttons?.find(button => button.style === "destructive")?.onPress?.();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe("ExcluirContaScreen", () => {
  it("pede confirmação e exclui a conta", async () => {
    confirmAlert();
    mockDeleteAccount.mockResolvedValueOnce(undefined);
    await render(<ExcluirContaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Excluir minha conta" }));

    expect(Alert.alert).toHaveBeenCalled();
    await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalledTimes(1));
  });

  it("não exclui se o usuário cancelar", async () => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await render(<ExcluirContaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Excluir minha conta" }));

    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it("oferece solicitação por e-mail se o endpoint não existir", async () => {
    confirmAlert();
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    mockDeleteAccount.mockRejectedValueOnce(new ApiError(404, {}));
    await render(<ExcluirContaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Excluir minha conta" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Solicitar por e-mail" }));

    expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^mailto:aquarioufpb@gmail\.com/));
    expect(openURL.mock.calls[0]?.[0]).toContain(encodeURIComponent("maria@ci.ufpb.br"));
  });

  it.each([403, 405])("também usa o e-mail quando a API responde %i", async status => {
    confirmAlert();
    mockDeleteAccount.mockRejectedValueOnce(new ApiError(status, {}));
    await render(<ExcluirContaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Excluir minha conta" }));

    expect(await screen.findByRole("button", { name: "Solicitar por e-mail" })).toBeTruthy();
  });

  it("abre a página com o que é apagado e o que continua", async () => {
    await render(<ExcluirContaScreen />);

    await fireEvent.press(
      screen.getByRole("link", { name: "Saiba o que é apagado e o que continua" })
    );

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      "https://www.aquarioufpb.com/excluir-conta"
    );
  });

  it("mostra outros erros", async () => {
    confirmAlert();
    mockDeleteAccount.mockRejectedValueOnce(new ApiError(500, { message: "Erro interno" }));
    await render(<ExcluirContaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Excluir minha conta" }));

    expect(await screen.findByText("Erro interno")).toBeTruthy();
  });
});

describe("PerfilScreen", () => {
  it("mostra os dados e leva à exclusão de conta", async () => {
    await renderWithQuery(<PerfilScreen />);

    expect(screen.getByText("Maria Silva")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Sair" }));
    await fireEvent.press(screen.getByRole("button", { name: "Excluir conta" }));

    expect(mockSignOut).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith("/excluir-conta");
  });

  it("abre a política de privacidade", async () => {
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Política de privacidade" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      "https://www.aquarioufpb.com/privacidade"
    );
  });
});

describe("OnboardingScreen", () => {
  it("avança pelos slides e conclui", async () => {
    await render(<OnboardingScreen />);
    expect(screen.getByLabelText("Página 1 de 4")).toBeTruthy();

    for (let i = 0; i < 3; i++) {
      await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    }
    expect(screen.getByLabelText("Página 4 de 4")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Pular" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Começar" }));

    expect(mockComplete).toHaveBeenCalledTimes(1);
  });

  it("pede permissão de notificações no último slide e conclui", async () => {
    jest.mocked(requestNotificationPermission).mockResolvedValueOnce(true);
    await render(<OnboardingScreen />);
    expect(screen.queryByRole("button", { name: "Ativar notificações" })).toBeNull();

    for (let i = 0; i < 3; i++) {
      await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    }
    await fireEvent.press(screen.getByRole("button", { name: "Ativar notificações" }));

    await waitFor(() => expect(mockComplete).toHaveBeenCalledTimes(1));
    expect(requestNotificationPermission).toHaveBeenCalledTimes(1);
  });

  it("permite pular", async () => {
    await render(<OnboardingScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Pular" }));

    expect(mockComplete).toHaveBeenCalledTimes(1);
  });
});
