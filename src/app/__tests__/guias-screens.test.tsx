import { fireEvent, render, screen } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import GuiaScreen from "@/app/guias/[...partes]";
import GuiasScreen from "@/app/guias/index";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import type { Usuario } from "@/types/usuario";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));

const mockAuth: { usuario: Usuario | null } = { usuario: null };
jest.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => mockAuth }));

beforeEach(() => {
  jest.clearAllMocks();
  mockAuth.usuario = null;
});

describe("GuiasScreen", () => {
  it("destaca o guia do curso do usuário", async () => {
    mockAuth.usuario = { curso: { id: "k1", nome: "Engenharia da Computação" } } as Usuario;
    await render(<GuiasScreen />);

    expect(screen.getByText("Seu curso")).toBeTruthy();
    expect(screen.getByText("Outros guias")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: /^Engenharia da Computação,/ }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/guias/[...partes]",
      params: { partes: ["engenharia-da-computacao"] },
    });
  });

  it("lista todos os guias quando o curso não tem guia", async () => {
    mockAuth.usuario = { curso: { id: "k9", nome: "Matemática" } } as Usuario;
    await render(<GuiasScreen />);

    expect(screen.queryByText("Seu curso")).toBeNull();
    expect(screen.getByRole("button", { name: /^Bem Vindo,/ })).toBeTruthy();
  });
});

describe("GuiaScreen", () => {
  it("mostra o índice do guia com seções e subseções", async () => {
    mockSearchParams.current = { partes: ["ciencia-da-computacao"] } as never;
    await render(<GuiaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Complementares Flexíveis" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/guias/[...partes]",
      params: { partes: ["ciencia-da-computacao", "estrutura-cc", "complementares-flexiveis"] },
    });
  });

  it("lê uma página e segue para a próxima", async () => {
    mockSearchParams.current = { partes: ["bem-vindo", "introducao"] } as never;
    await render(<GuiaScreen />);

    expect(screen.getByText("Introdução")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Anterior/ })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Próxima: Dicas" }));

    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: "/guias/[...partes]",
      params: { partes: ["bem-vindo", "dicas"] },
    });
  });

  it("abre links externos no navegador e links do site dentro do app", async () => {
    mockSearchParams.current = { partes: ["grupos", "pet"] } as never;
    await render(<GuiaScreen />);

    const [externo] = screen.getAllByRole("link", { name: /petccufpb/ });
    if (externo) {
      await fireEvent.press(externo);
    }
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      expect.stringContaining("petccufpb.com.br")
    );
  });

  it("leva as páginas do site para as telas do app", async () => {
    mockSearchParams.current = { partes: ["grupos", "laboratorios"] } as never;
    await render(<GuiaScreen />);

    await fireEvent.press(screen.getByRole("link", { name: /laboratórios do CI/ }));

    expect(mockRouter.push).toHaveBeenCalledWith("/entidades");
  });

  it("mostra as imagens com texto alternativo", async () => {
    mockSearchParams.current = { partes: ["informacoes", "transporte"] } as never;
    await render(<GuiaScreen />);

    expect(screen.getByRole("imagebutton", { name: "Mapa de paradas e linhas" })).toBeTruthy();
  });

  it("trata links quebrados", async () => {
    mockSearchParams.current = { partes: "bem-vindo/nao-existe" } as never;
    await render(<GuiaScreen />);

    expect(screen.getByText(/não existe mais/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Ver todos os guias" }));
    expect(mockRouter.replace).toHaveBeenCalledWith("/guias");
  });
});
