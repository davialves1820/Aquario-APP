import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import VagaScreen from "@/app/vagas/[id]";
import VagasScreen from "@/app/vagas/index";
import NovaVagaScreen from "@/app/vagas/nova";
import { ApiError } from "@/lib/api/api-error";
import { perfilService } from "@/lib/api/services/perfil";
import { vagasService } from "@/lib/api/services/vagas";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { makeVinculo } from "@/test-utils/perfil";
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
const mockUsuario = { current: { papelPlataforma: "USER" } };
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: mockUsuario.current }),
}));
jest.mock("@/lib/api/services/perfil", () => ({ perfilService: { meusVinculos: jest.fn() } }));
jest.mock("@/lib/api/services/entidades", () => ({
  entidadesService: {
    list: jest.fn().mockResolvedValue([
      { id: "e-tril", nome: "TRIL" },
      { id: "e-aria", nome: "ARIA" },
    ]),
  },
}));

const service = jest.mocked(vagasService);
const vinculos = jest.mocked(perfilService.meusVinculos);
const aria = { ...makeVinculo().entidade, id: "e-aria", nome: "ARIA" };
const tril = { ...makeVinculo().entidade, id: "e-tril", nome: "TRIL" };
const futuro = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();

function dataFutura() {
  const data = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(data.getDate())}/${pad(data.getMonth() + 1)}/${data.getFullYear()}`;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUsuario.current = { papelPlataforma: "USER" };
  mockSearchParams.current = {};
  service.list.mockResolvedValue([makeVaga({ dataFinalizacao: futuro })]);
  vinculos.mockResolvedValue([makeVinculo({ papel: "ADMIN", entidade: aria })]);
});

describe("botão Divulgar vaga", () => {
  it("aparece para administradores de entidade e abre o formulário", async () => {
    await renderWithQuery(<VagasScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Divulgar vaga" }));
    expect(mockRouter.push).toHaveBeenCalledWith("/vagas/nova");
  });

  it("aparece mesmo com o mural vazio", async () => {
    service.list.mockResolvedValue([]);
    await renderWithQuery(<VagasScreen />);

    expect(await screen.findByRole("button", { name: "Divulgar vaga" })).toBeTruthy();
    expect(screen.getByText(/Nenhuma vaga aberta no momento/)).toBeTruthy();
  });

  it("não aparece para quem é só membro", async () => {
    vinculos.mockResolvedValue([makeVinculo({ papel: "MEMBRO", entidade: aria })]);
    await renderWithQuery(<VagasScreen />);

    expect(await screen.findByText("Estágio em Desenvolvimento Web")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Divulgar vaga" })).toBeNull();
  });
});

describe("NovaVagaScreen", () => {
  it("explica quando o usuário não administra nenhuma entidade", async () => {
    vinculos.mockResolvedValue([]);
    await renderWithQuery(<NovaVagaScreen />);

    expect(await screen.findByText(/Só administradores de uma entidade/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Publicar vaga" })).toBeNull();
  });

  it("valida antes de enviar", async () => {
    await renderWithQuery(<NovaVagaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Publicar vaga" }));

    expect(screen.getByText("Informe o título da vaga.")).toBeTruthy();
    expect(screen.getByText("Revise os campos destacados.")).toBeTruthy();
    // Com uma entidade só, ela já vem escolhida.
    expect(screen.queryByText("Escolha a entidade que publica a vaga.")).toBeNull();
    expect(service.criar).not.toHaveBeenCalled();
  });

  it("publica a vaga e abre o detalhe", async () => {
    service.criar.mockResolvedValue(makeVaga({ id: "nova" }));
    await renderWithQuery(<NovaVagaScreen />);

    await fireEvent.changeText(await screen.findByLabelText("Título da vaga"), "Bolsista de IA");
    await fireEvent.press(screen.getByRole("button", { name: /Tipo de vaga/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "Pesquisa" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "Dados" }));
    await fireEvent.changeText(screen.getByLabelText("Link para inscrição"), "https://f.example/x");
    await fireEvent.changeText(screen.getByLabelText("Inscrições até (DD/MM/AAAA)"), dataFutura());
    await fireEvent.changeText(screen.getByLabelText("Descrição"), "Projeto de visão.");
    await fireEvent.changeText(
      screen.getByLabelText("Requisitos (um por linha)"),
      "Python\nÁlgebra linear"
    );
    await fireEvent.press(screen.getByRole("button", { name: "Publicar vaga" }));

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({
        pathname: "/vagas/[id]",
        params: { id: "nova" },
      })
    );
    expect(service.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        entidadeId: "e-aria",
        titulo: "Bolsista de IA",
        tipoVaga: "PESQUISA",
        areas: ["Dados"],
        requisitos: ["Python", "Álgebra linear"],
        salario: null,
      })
    );
  });

  it("pede a entidade quando há mais de uma e mostra o erro da API", async () => {
    vinculos.mockResolvedValue([
      makeVinculo({ id: "a", papel: "ADMIN", entidade: aria }),
      makeVinculo({ id: "b", papel: "ADMIN", entidade: tril }),
    ]);
    service.criar.mockRejectedValue(
      new ApiError(403, { message: "Você não tem permissão para criar vagas por esta entidade." })
    );
    await renderWithQuery(<NovaVagaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Publicar vaga" }));
    expect(screen.getByText("Escolha a entidade que publica a vaga.")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: /Entidade/ }));
    await fireEvent.press(screen.getByText("TRIL"));
    await fireEvent.changeText(screen.getByLabelText("Título da vaga"), "Monitoria");
    await fireEvent.press(screen.getByRole("button", { name: /Tipo de vaga/ }));
    await fireEvent.press(screen.getByText("Voluntário"));
    await fireEvent.changeText(screen.getByLabelText("Link para inscrição"), "https://f.example/y");
    await fireEvent.changeText(screen.getByLabelText("Inscrições até (DD/MM/AAAA)"), dataFutura());
    await fireEvent.changeText(screen.getByLabelText("Descrição"), "Ajudar na disciplina.");
    await fireEvent.press(screen.getByRole("button", { name: "Publicar vaga" }));

    expect(
      await screen.findByText("Você não tem permissão para criar vagas por esta entidade.")
    ).toBeTruthy();
    expect(service.criar).toHaveBeenCalledWith(expect.objectContaining({ entidadeId: "e-tril" }));
  });

  it("deixa o administrador da plataforma escolher qualquer entidade", async () => {
    mockUsuario.current = { papelPlataforma: "MASTER_ADMIN" };
    vinculos.mockResolvedValue([]);
    await renderWithQuery(<NovaVagaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: /Entidade/ }));
    expect(screen.getByText("ARIA")).toBeTruthy();
    expect(screen.getByText("TRIL")).toBeTruthy();
  });
});

describe("excluir vaga", () => {
  beforeEach(() => {
    mockSearchParams.current = { id: "v1" };
    service.byId.mockResolvedValue(makeVaga({ dataFinalizacao: futuro }));
  });

  it("administrador da entidade exclui depois de confirmar", async () => {
    service.excluir.mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, "alert");
    await renderWithQuery(<VagaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Excluir vaga" }));
    const botoes = alert.mock.calls[0]?.[2] ?? [];
    botoes.find(botao => botao.text === "Excluir")?.onPress?.();

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/vagas"));
    expect(service.excluir).toHaveBeenCalledWith("v1");
  });

  it("não mostra o botão para quem não administra a entidade da vaga", async () => {
    vinculos.mockResolvedValue([makeVinculo({ papel: "ADMIN", entidade: tril })]);
    await renderWithQuery(<VagaScreen />);

    expect(await screen.findByText("Estágio em Desenvolvimento Web")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Excluir vaga" })).toBeNull();
  });
});
