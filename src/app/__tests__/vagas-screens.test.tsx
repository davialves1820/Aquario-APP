import { fireEvent, screen } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { Share } from "react-native";

import VagaScreen from "@/app/vagas/[id]";
import VagasScreen from "@/app/vagas/index";
import { ApiError } from "@/lib/api/api-error";
import { vagasService } from "@/lib/api/services/vagas";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";
import { makeVaga } from "@/test-utils/vagas";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
jest.mock("@/lib/api/services/vagas", () => ({
  vagasService: { list: jest.fn(), byId: jest.fn(), criar: jest.fn(), excluir: jest.fn() },
}));
// Usuário comum, sem vínculos de administrador: nenhum botão de gestão aparece.
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: { papelPlataforma: "USER" } }),
}));
jest.mock("@/lib/api/services/perfil", () => ({
  perfilService: { meusVinculos: jest.fn().mockResolvedValue([]) },
}));
jest.mock("@/lib/api/services/entidades", () => ({
  entidadesService: { list: jest.fn().mockResolvedValue([]) },
}));

const service = jest.mocked(vagasService);
const futuro = (dias: number) => new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();

beforeEach(() => jest.clearAllMocks());

describe("VagasScreen", () => {
  beforeEach(() => {
    service.list.mockResolvedValue([
      makeVaga({ id: "lab", dataFinalizacao: futuro(10) }),
      makeVaga({
        id: "empresa",
        titulo: "Dev Júnior",
        tipoVaga: "CLT",
        dataFinalizacao: futuro(5),
        entidade: { id: "e2", nome: "Dhauz", tipo: "EMPRESA" },
      }),
    ]);
  });

  it("lista as vagas abertas e filtra por tipo e entidade", async () => {
    await renderWithQuery(<VagasScreen />);

    expect(await screen.findByText("2 vagas abertas")).toBeTruthy();
    expect(screen.getByText("Tipo de vaga")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Filtrar por CLT" }));
    expect(screen.getByText("1 vaga aberta")).toBeTruthy();
    expect(screen.getByText("Dev Júnior")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Filtrar por Laboratórios" }));
    expect(screen.getByText("Nenhuma vaga com esses filtros.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("2 vagas abertas")).toBeTruthy();
  });

  it("abre o detalhe da vaga", async () => {
    await renderWithQuery(<VagasScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: /^Dev Júnior, CLT, Dhauz/ }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/vagas/[id]",
      params: { id: "empresa" },
    });
  });

  it("explica quando não há vagas abertas", async () => {
    service.list.mockReset().mockResolvedValue([]);
    await renderWithQuery(<VagasScreen />);

    expect(await screen.findByText(/Nenhuma vaga aberta no momento/)).toBeTruthy();
  });

  it("mostra erro com nova tentativa", async () => {
    service.list.mockReset().mockRejectedValue(new ApiError(500, {}));
    await renderWithQuery(<VagasScreen />);

    expect(await screen.findByRole("button", { name: "Tentar novamente" })).toBeTruthy();
  });
});

describe("VagaScreen", () => {
  beforeEach(() => {
    mockSearchParams.current = { id: "v1" };
  });

  it("mostra prazo, inscrição, entidade e compartilha", async () => {
    service.byId.mockResolvedValue(makeVaga({ dataFinalizacao: futuro(3) }));
    const share = jest
      .spyOn(Share, "share")
      .mockResolvedValue({ action: "sharedAction", activityType: undefined });
    await renderWithQuery(<VagaScreen />);

    expect(await screen.findByText(/^Encerra em 3 dias/)).toBeTruthy();
    expect(screen.getByText("Estágio · R$ 1.000")).toBeTruthy();
    expect(screen.getByText("• Saber React")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Inscrever-se" }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith("https://forms.example.com/inscricao");

    await fireEvent.press(screen.getByRole("button", { name: "Compartilhar vaga" }));
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining("https://www.aquarioufpb.com/vagas/v1"),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Ver perfil de ARIA" }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/entidades/[slug]",
      params: { slug: "aria" },
    });
  });

  it("sinaliza vaga encerrada aberta por link e esconde a inscrição", async () => {
    service.byId.mockResolvedValue(makeVaga({ expirada: true, dataFinalizacao: futuro(-2) }));
    await renderWithQuery(<VagaScreen />);

    expect(await screen.findByText(/^Inscrições encerradas em/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Inscrever-se" })).toBeNull();
  });

  it("não oferece inscrição com link inseguro", async () => {
    service.byId.mockResolvedValue(
      makeVaga({ dataFinalizacao: futuro(3), linkInscricao: "javascript:alert(1)" })
    );
    await renderWithQuery(<VagaScreen />);

    await screen.findByText(/^Encerra em/);
    expect(screen.queryByRole("button", { name: "Inscrever-se" })).toBeNull();
  });

  it("trata vaga removida", async () => {
    service.byId.mockRejectedValue(new ApiError(404, {}));
    await renderWithQuery(<VagaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Ver vagas abertas" }));
    expect(mockRouter.replace).toHaveBeenCalledWith("/vagas");
  });
});
