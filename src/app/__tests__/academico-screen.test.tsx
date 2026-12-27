import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import DadosAcademicosScreen from "@/app/academico";
import { ApiError } from "@/lib/api/api-error";
import { sigaaService } from "@/lib/api/services/sigaa";
import { makeDadosAcademicos } from "@/test-utils/sigaa";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("@/lib/api/services/sigaa", () => ({ sigaaService: { dadosAcademicos: jest.fn() } }));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

const mocked = jest.mocked(sigaaService.dadosAcademicos);

beforeEach(() => jest.clearAllMocks());

describe("DadosAcademicosScreen", () => {
  it("mostra CRA, progresso, prazos e notas por semestre", async () => {
    mocked.mockResolvedValue(makeDadosAcademicos());
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByText("8,42")).toBeTruthy();
    expect(screen.getByText("Sincronizado em 25/11/2026 às 14:05 · 2026.2")).toBeTruthy();
    expect(screen.getByText("Prazo máximo para concluir: 2030.2")).toBeTruthy();
    expect(screen.getByLabelText("Obrigatórias: 1200 de 2400 horas, 50%")).toBeTruthy();
    expect(screen.getByText("Lista 3")).toBeTruthy();
    expect(screen.getByText("Estruturas de Dados · qua, 26/11 às 23:59")).toBeTruthy();
    expect(screen.getByText("Unidades: 8,0 · 7,5 · Média: 7,8 · Faltas: 2")).toBeTruthy();
    expect(screen.getByText("2026.2")).toBeTruthy();
  });

  it("explica como conectar quando o SIGAA não está conectado", async () => {
    mocked.mockResolvedValue({ connection: null, snapshot: null });
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByText("SIGAA não conectado")).toBeTruthy();
    expect(screen.getByText(/nunca pede nem guarda a sua senha do SIGAA/)).toBeTruthy();
  });

  it("indica sincronização pendente quando conectado sem dados", async () => {
    mocked.mockResolvedValue(makeDadosAcademicos({ snapshot: null }));
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByText("Sincronização pendente")).toBeTruthy();
  });

  it("abre o fluxo do site e recarrega ao voltar", async () => {
    mocked.mockResolvedValue({ connection: null, snapshot: null });
    await renderWithQuery(<DadosAcademicosScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Conectar o SIGAA no site" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      "https://www.aquarioufpb.com/me/academico"
    );
    await waitFor(() => expect(mocked).toHaveBeenCalledTimes(2));
  });

  it("explica quando o servidor ainda não tem a rota", async () => {
    mocked.mockRejectedValue(new ApiError(404, {}));
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByText("Dados acadêmicos ainda não disponíveis")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  });

  it("mostra o erro e permite tentar de novo", async () => {
    mocked.mockRejectedValueOnce(new ApiError(500, { message: "Falha no servidor" }));
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByText("Falha no servidor")).toBeTruthy();
    mocked.mockResolvedValueOnce(makeDadosAcademicos());
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("8,42")).toBeTruthy();
  });

  it("mostra traço quando o SIGAA não informa o CRA", async () => {
    const dados = makeDadosAcademicos();
    dados.snapshot!.payload.curriculum.cra = { value: null, source: "unavailable" };
    mocked.mockResolvedValue(dados);
    await renderWithQuery(<DadosAcademicosScreen />);

    expect(await screen.findByLabelText("CRA não informado")).toBeTruthy();
  });
});
