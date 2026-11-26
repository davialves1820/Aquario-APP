import { fireEvent, render, screen } from "@testing-library/react-native";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

import ExplorarScreen from "@/app/(tabs)/explorar";
import SobreScreen from "@/app/sobre";
import {
  APP_REPO_URL,
  AQUARIO_REPO_URL,
  PRIVACY_POLICY_URL,
  SIGAA_CAIU_URL,
  SITE_URL,
  SUPPORT_EMAIL,
} from "@/constants/app";
import { mockRouter } from "@/test-utils/expo-router-mock";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { version: "1.2.3" } },
}));

beforeEach(() => jest.clearAllMocks());

describe("SobreScreen", () => {
  it("apresenta o Aquário, a licença e a versão do app", async () => {
    await render(<SobreScreen />);

    expect(screen.getByText(/centraliza guias, entidades, projetos/)).toBeTruthy();
    expect(screen.getByText("• Vagas perdidas em e-mails")).toBeTruthy();
    expect(screen.getByText("• Comunidade conectada e colaborativa")).toBeTruthy();
    expect(screen.getByText(/licença MIT/)).toBeTruthy();
    expect(screen.getByText(/Não é um aplicativo oficial da UFPB/)).toBeTruthy();
    expect(screen.getByText(`Versão 1.2.3 · ${SUPPORT_EMAIL}`)).toBeTruthy();
  });

  it.each([
    ["Abrir o site", SITE_URL],
    ["Código do app no GitHub", APP_REPO_URL],
    ["Código do site no GitHub", AQUARIO_REPO_URL],
    ["Política de privacidade", PRIVACY_POLICY_URL],
  ])("o botão %s abre %s no navegador", async (titulo, url) => {
    await render(<SobreScreen />);

    await fireEvent.press(screen.getByRole("button", { name: titulo }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(url);
  });

  it("abre o e-mail de contato", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await render(<SobreScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Fale com a gente" }));

    expect(openURL).toHaveBeenCalledWith(`mailto:${SUPPORT_EMAIL}`);
  });

  it("avisa quando a versão não está disponível", async () => {
    const config = Constants as { expoConfig: { version?: string } | null };
    const original = config.expoConfig;
    config.expoConfig = null;
    try {
      await render(<SobreScreen />);
      expect(screen.getByText(`Versão desconhecida · ${SUPPORT_EMAIL}`)).toBeTruthy();
    } finally {
      config.expoConfig = original;
    }
  });
});

describe("Explorar: SIGAA Caiu?", () => {
  it("abre o monitor do SIGAA no navegador, sem navegar no app", async () => {
    await render(<ExplorarScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /SIGAA Caiu\?/ }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(SIGAA_CAIU_URL);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it("continua navegando para os módulos internos", async () => {
    await render(<ExplorarScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /Grade curricular/ }));

    expect(mockRouter.push).toHaveBeenCalledWith("/grade");
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });
});
