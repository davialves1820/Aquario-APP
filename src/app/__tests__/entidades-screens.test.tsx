import { fireEvent, screen } from "@testing-library/react-native";
import { Linking } from "react-native";

import EntidadeScreen from "@/app/entidades/[slug]";
import EntidadesScreen from "@/app/entidades/index";
import ProjetoScreen from "@/app/projetos/[slug]";
import { ApiError } from "@/lib/api/api-error";
import { entidadesService } from "@/lib/api/services/entidades";
import { makeEntidade, makeEntidadeDetalhe, makeMembro, makeProjeto } from "@/test-utils/entidades";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));
jest.mock("@/lib/api/services/entidades", () => ({
  entidadesService: { list: jest.fn(), bySlug: jest.fn(), projetos: jest.fn(), projeto: jest.fn() },
}));
// Usuário sem vínculos: o detalhe do projeto não oferece edição.
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: { id: "u-visitante", papelPlataforma: "USER" } }),
}));
jest.mock("@/lib/api/services/perfil", () => ({
  perfilService: { meusVinculos: jest.fn().mockResolvedValue([]) },
}));

const service = jest.mocked(entidadesService);

beforeEach(() => jest.clearAllMocks());

describe("EntidadesScreen", () => {
  beforeEach(() => {
    service.list.mockResolvedValue([
      makeEntidade({ slug: "tril", nome: "TRIL", subtitle: "Robótica" }),
      makeEntidade({ slug: "aria", nome: "ARIA" }),
      makeEntidade({ slug: "ca", nome: "CA de Computação", tipo: "CENTRO_ACADEMICO" }),
    ]);
  });

  it("lista as entidades com contagem e filtro por tipo", async () => {
    await renderWithQuery(<EntidadesScreen />);

    expect(await screen.findByText("3 entidades")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Filtrar por Centro Acadêmico" }));

    expect(screen.getByText("1 entidade")).toBeTruthy();
    expect(screen.getByRole("button", { name: "CA de Computação, Centro Acadêmico" })).toBeTruthy();
    expect(screen.queryByText("ARIA")).toBeNull();
  });

  it("busca e abre o perfil", async () => {
    await renderWithQuery(<EntidadesScreen />);
    await screen.findByText("3 entidades");

    await fireEvent.changeText(screen.getByLabelText("Buscar entidade"), "robo");
    await fireEvent.press(screen.getByRole("button", { name: "TRIL, Laboratório" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/entidades/[slug]",
      params: { slug: "tril" },
    });
  });

  it("avisa quando a busca não encontra nada", async () => {
    await renderWithQuery(<EntidadesScreen />);
    await screen.findByText("3 entidades");

    await fireEvent.changeText(screen.getByLabelText("Buscar entidade"), "inexistente");

    expect(screen.getByText("Nenhuma entidade encontrada.")).toBeTruthy();
  });

  it("mostra erro com nova tentativa", async () => {
    service.list.mockReset().mockRejectedValue(new ApiError(500, {}));
    await renderWithQuery(<EntidadesScreen />);

    expect(await screen.findByRole("button", { name: "Tentar novamente" })).toBeTruthy();
  });
});

describe("EntidadeScreen", () => {
  beforeEach(() => {
    mockSearchParams.current = { slug: "aria" };
  });

  it("mostra perfil, links, projetos e membros atuais e antigos", async () => {
    service.bySlug.mockResolvedValue(
      makeEntidadeDetalhe({
        membros: [
          makeMembro({ nome: "Ana Souza", cargo: { id: "c1", nome: "Coordenadora" } }),
          makeMembro({ nome: "Carlos Lima", endedAt: "2020-01-01T00:00:00.000Z" }),
        ],
      })
    );
    service.projetos.mockResolvedValue([makeProjeto()]);
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderWithQuery(<EntidadeScreen />);

    expect(await screen.findByText("Laboratório de IA do CI.")).toBeTruthy();
    expect(screen.getByText("LIEPE - 1º andar · CI")).toBeTruthy();
    expect(screen.getByLabelText("Ana Souza, Coordenadora · Ciência da Computação")).toBeTruthy();
    expect(screen.getByText("Ex-membros")).toBeTruthy();
    expect(screen.getByText("Carlos Lima")).toBeTruthy();
    expect(service.projetos).toHaveBeenCalledWith("e-aria");

    await fireEvent.press(screen.getByRole("button", { name: "E-mail" }));
    expect(openURL).toHaveBeenCalledWith("mailto:aria@ci.ufpb.br");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Classificador de expressões" })
    );
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/projetos/[slug]",
      params: { slug: "classificador" },
    });
  });

  it("informa quando não há projetos nem membros", async () => {
    service.bySlug.mockResolvedValue(makeEntidadeDetalhe());
    service.projetos.mockResolvedValue([]);
    await renderWithQuery(<EntidadeScreen />);

    expect(await screen.findByText("Nenhum projeto publicado.")).toBeTruthy();
    expect(screen.getByText("Nenhum membro atual cadastrado.")).toBeTruthy();
  });

  it("trata entidade inexistente (link compartilhado antigo)", async () => {
    service.bySlug.mockRejectedValue(new ApiError(404, { code: "ENTIDADE_NOT_FOUND" }));
    await renderWithQuery(<EntidadeScreen />);

    expect(await screen.findByText("Entidade não encontrada.")).toBeTruthy();
  });
});

describe("ProjetoScreen", () => {
  beforeEach(() => {
    mockSearchParams.current = { slug: "classificador" };
  });

  it("mostra o projeto com autores, links e texto", async () => {
    service.projeto.mockResolvedValue(makeProjeto());
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderWithQuery(<ProjetoScreen />);

    expect(await screen.findByText("Classificador de expressões")).toBeTruthy();
    expect(screen.getByText("Desde 03/2026")).toBeTruthy();
    expect(screen.getByText("#ia  #visão")).toBeTruthy();
    expect(screen.getByText("85,88%")).toBeTruthy();
    expect(screen.getByText("Maria Lima")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Repositório" }));
    expect(openURL).toHaveBeenCalledWith("https://github.com/exemplo/classificador");

    await fireEvent.press(screen.getByRole("link", { name: "Abrir ARIA" }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/entidades/[slug]",
      params: { slug: "aria" },
    });
  });

  it("trata projeto inexistente", async () => {
    service.projeto.mockRejectedValue(new ApiError(404, {}));
    await renderWithQuery(<ProjetoScreen />);

    expect(await screen.findByText("Projeto não encontrado.")).toBeTruthy();
  });
});
