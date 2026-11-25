import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import ProjetosScreen from "@/app/projetos/index";
import { ApiError } from "@/lib/api/api-error";
import { projetosService } from "@/lib/api/services/projetos";
import { makeProjeto } from "@/test-utils/entidades";
import { mockRouter } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("@/lib/api/services/projetos", () => ({ projetosService: { catalogo: jest.fn() } }));

const mocked = jest.mocked(projetosService.catalogo);

function pagina(page: number, totalPages: number, slugs: string[]) {
  return {
    projetos: slugs.map(slug => makeProjeto({ slug, titulo: `Projeto ${slug}` })),
    pagination: { page, limit: 20, total: totalPages * slugs.length, totalPages },
  };
}

beforeEach(() => jest.clearAllMocks());

describe("ProjetosScreen", () => {
  it("lista os projetos com o autor e abre o detalhe", async () => {
    mocked.mockResolvedValue(pagina(1, 1, ["a", "b"]));
    await renderWithQuery(<ProjetosScreen />);

    expect(await screen.findByText("2 projetos")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Projeto a, por ARIA" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/projetos/[slug]",
      params: { slug: "a" },
    });
    expect(mocked).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, orderBy: "dataInicio", order: "desc" })
    );
  });

  it("aplica filtro e ordenação na consulta", async () => {
    mocked.mockResolvedValue(pagina(1, 1, ["a"]));
    await renderWithQuery(<ProjetosScreen />);
    await screen.findByText("1 projeto");

    await fireEvent.press(screen.getByText("Laboratórios"));
    await fireEvent.press(screen.getByText("Título (A–Z)"));

    await waitFor(() =>
      expect(mocked).toHaveBeenLastCalledWith(
        expect.objectContaining({ tipoEntidade: "LABORATORIO", orderBy: "titulo", order: "asc" })
      )
    );
  });

  it("busca no servidor depois de parar de digitar", async () => {
    mocked.mockResolvedValue(pagina(1, 1, ["a"]));
    await renderWithQuery(<ProjetosScreen />);
    await screen.findByText("1 projeto");

    await fireEvent.changeText(screen.getByLabelText("Buscar projeto"), " visão ");

    await waitFor(() =>
      expect(mocked).toHaveBeenLastCalledWith(expect.objectContaining({ search: "visão" }))
    );
  });

  it("carrega a próxima página ao chegar no fim da lista", async () => {
    mocked.mockResolvedValueOnce(pagina(1, 2, ["a"])).mockResolvedValueOnce(pagina(2, 2, ["b"]));
    await renderWithQuery(<ProjetosScreen />);
    await screen.findByText("Projeto a");

    await fireEvent(screen.getByTestId("lista-projetos"), "onEndReached");

    expect(await screen.findByText("Projeto b")).toBeTruthy();
    expect(mocked).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  });

  it("mostra a lista vazia", async () => {
    mocked.mockResolvedValue({
      projetos: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    await renderWithQuery(<ProjetosScreen />);

    expect(await screen.findByText("Nenhum projeto encontrado.")).toBeTruthy();
  });

  it("mostra o erro e tenta de novo", async () => {
    mocked.mockRejectedValueOnce(new ApiError(500, { message: "Falha ao listar" }));
    await renderWithQuery(<ProjetosScreen />);

    expect(await screen.findByText("Falha ao listar")).toBeTruthy();
    mocked.mockResolvedValueOnce(pagina(1, 1, ["a"]));
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Projeto a")).toBeTruthy();
  });
});
