import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import BuscaScreen from "@/app/busca";
import { ApiError } from "@/lib/api/api-error";
import { searchService } from "@/lib/api/services/search";
import { RECENTES_KEY } from "@/lib/busca/recentes";
import { mockRouter } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";
import type { SearchResponse } from "@/types/search";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
jest.mock("@/lib/api/services/search", () => ({
  REMOTE_MIN_LENGTH: 3,
  searchService: { search: jest.fn() },
}));

const service = jest.mocked(searchService);
const vazio: SearchResponse["results"] = {
  paginas: [],
  entidades: [],
  vagas: [],
  projetos: [],
  disciplinas: [],
};

function respond(results: Partial<SearchResponse["results"]>) {
  service.search.mockImplementation(query =>
    Promise.resolve({ query, results: { ...vazio, ...results } })
  );
}

async function digitar(texto: string) {
  await fireEvent.changeText(screen.getByLabelText("Buscar no Aquário"), texto);
  // Passa o debounce de 300 ms.
  await act(() => jest.advanceTimersByTimeAsync(350));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(async () => {
  jest.useRealTimers();
  onlineManager.setOnline(true);
  await AsyncStorage.clear();
});

describe("BuscaScreen", () => {
  it("mostra guias e salas na hora e os resultados da API depois do debounce", async () => {
    respond({
      entidades: [{ id: "e1", nome: "ARIA", slug: "aria", tipo: "LABORATORIO", imagePath: null }],
    });
    await renderWithQuery(<BuscaScreen />);

    await fireEvent.changeText(screen.getByLabelText("Buscar no Aquário"), "ci 31");
    expect(screen.getByText("Salas")).toBeTruthy();
    expect(service.search).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTimeAsync(350));
    await waitFor(() => expect(service.search).toHaveBeenCalledTimes(1));
    expect(service.search).toHaveBeenCalledWith("ci 31", expect.anything());
    expect(await screen.findByText("Entidades")).toBeTruthy();
  });

  it("só chama a API uma vez enquanto o usuário digita", async () => {
    respond({});
    await renderWithQuery(<BuscaScreen />);
    const campo = screen.getByLabelText("Buscar no Aquário");

    for (const parcial of ["ari", "aria", "aria l", "aria la"]) {
      await fireEvent.changeText(campo, parcial);
      await act(() => jest.advanceTimersByTimeAsync(100));
    }
    await act(() => jest.advanceTimersByTimeAsync(350));

    await waitFor(() => expect(service.search).toHaveBeenCalledTimes(1));
    expect(service.search).toHaveBeenCalledWith("aria la", expect.anything());
  });

  it("abre o resultado no app e guarda a busca recente", async () => {
    respond({ vagas: [{ id: "v1", titulo: "Estágio em Dados", tipoVaga: "ESTAGIO" }] });
    await renderWithQuery(<BuscaScreen />);
    await digitar("estágio");

    await fireEvent.press(await screen.findByRole("button", { name: "Estágio em Dados, Estágio" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/vagas/[id]",
      params: { id: "v1" },
    });
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(RECENTES_KEY)) ?? "[]")).toEqual(["estágio"])
    );
  });

  it("abre no navegador as páginas do site que o app não tem", async () => {
    respond({ paginas: [{ id: "sobre", titulo: "Sobre", descricao: "O projeto", url: "/sobre" }] });
    await renderWithQuery(<BuscaScreen />);
    await digitar("sobre");

    await fireEvent.press(await screen.findByRole("link", { name: "Sobre, O projeto" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith("https://www.aquarioufpb.com/sobre");
  });

  it("sem conexão, avisa e mantém guias e salas", async () => {
    service.search.mockRejectedValue(new ApiError(0, { code: "NETWORK_ERROR" }));
    await renderWithQuery(<BuscaScreen />);
    await digitar("transporte");

    expect(await screen.findByText(/Sem conexão: mostrando só guias e salas/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Transporte,/ })).toBeTruthy();
  });

  it("avisa quando nada é encontrado", async () => {
    respond({});
    await renderWithQuery(<BuscaScreen />);
    await digitar("zzzzzz");

    expect(await screen.findByText("Nada encontrado para “zzzzzz”.")).toBeTruthy();
  });

  it("lista, reaproveita e limpa as buscas recentes", async () => {
    await AsyncStorage.setItem(RECENTES_KEY, JSON.stringify(["mapas", "aria"]));
    respond({});
    await renderWithQuery(<BuscaScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Buscar aria" }));
    expect(screen.getByLabelText("Buscar no Aquário").props.value).toBe("aria");

    await fireEvent.changeText(screen.getByLabelText("Buscar no Aquário"), "");
    await fireEvent.press(screen.getByRole("button", { name: "Limpar" }));
    expect(screen.queryByText("Buscas recentes")).toBeNull();
    expect(screen.getByText(/Digite pelo menos 3 letras/)).toBeTruthy();
  });
});
