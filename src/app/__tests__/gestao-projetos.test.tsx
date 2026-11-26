import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import EditarProjetoScreen from "@/app/projetos/editar/[slug]";
import NovoProjetoScreen from "@/app/projetos/novo";
import ProjetoScreen from "@/app/projetos/[slug]";
import ProjetosScreen from "@/app/projetos/index";
import { ApiError } from "@/lib/api/api-error";
import { entidadesService } from "@/lib/api/services/entidades";
import { perfilService } from "@/lib/api/services/perfil";
import { projetosService } from "@/lib/api/services/projetos";
import { FotoInvalidaError, escolherFoto } from "@/lib/perfil/foto";
import { makeProjeto } from "@/test-utils/entidades";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { makeVinculo } from "@/test-utils/perfil";
import { renderWithQuery } from "@/test-utils/render";
import type { AutorProjeto } from "@/types/projeto";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));
jest.mock("@/lib/api/services/projetos", () => ({
  projetosService: {
    catalogo: jest.fn(),
    criar: jest.fn(),
    atualizar: jest.fn(),
    atualizarAutores: jest.fn(),
    enviarCapa: jest.fn(),
    removerCapa: jest.fn(),
    buscarUsuarios: jest.fn(),
  },
}));
jest.mock("@/lib/api/services/entidades", () => ({
  entidadesService: { list: jest.fn(), projeto: jest.fn() },
}));
jest.mock("@/lib/api/services/perfil", () => ({ perfilService: { meusVinculos: jest.fn() } }));
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: { id: "u1", nome: "Davi", papelPlataforma: "USER" } }),
}));
jest.mock("@/lib/perfil/foto", () => ({
  ...jest.requireActual("@/lib/perfil/foto"),
  escolherFoto: jest.fn(),
}));

const projetos = jest.mocked(projetosService);
const entidades = jest.mocked(entidadesService);
const vinculos = jest.mocked(perfilService.meusVinculos);
const aria = { ...makeVinculo().entidade, id: "e-aria", nome: "ARIA" };
const pessoa = (id: string, nome: string, principal = false): AutorProjeto => ({
  id: `a-${id}`,
  autorPrincipal: principal,
  usuario: { id, nome, slug: id, urlFotoPerfil: null },
  entidade: null,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams.current = {};
  vinculos.mockResolvedValue([makeVinculo({ papel: "ADMIN", entidade: aria })]);
  entidades.list.mockResolvedValue([
    { id: "e-aria", nome: "ARIA" },
    { id: "e-tril", nome: "TRIL Lab" },
  ] as never);
  projetos.criar.mockImplementation(payload =>
    Promise.resolve(makeProjeto({ slug: payload.slug }))
  );
  projetos.atualizar.mockResolvedValue(makeProjeto());
  projetos.atualizarAutores.mockResolvedValue({});
  projetos.removerCapa.mockResolvedValue({});
  projetos.buscarUsuarios.mockResolvedValue([]);
});

describe("catálogo", () => {
  it("abre o formulário de novo projeto", async () => {
    projetos.catalogo.mockResolvedValue({
      projetos: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    await renderWithQuery(<ProjetosScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Publicar projeto" }));
    expect(mockRouter.push).toHaveBeenCalledWith("/projetos/novo");
  });
});

describe("NovoProjetoScreen", () => {
  it("exige o título", async () => {
    await renderWithQuery(<NovoProjetoScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Publicar projeto" }));

    expect(screen.getByText("O título do projeto é obrigatório.")).toBeTruthy();
    expect(projetos.criar).not.toHaveBeenCalled();
  });

  it("publica em nome da entidade, com coautor e capa, e abre o projeto", async () => {
    jest
      .mocked(escolherFoto)
      .mockResolvedValue({ uri: "file:///c.jpg", mimeType: "image/jpeg", nome: "c.jpg" });
    projetos.enviarCapa.mockResolvedValue("https://blob/capa.jpg");
    projetos.buscarUsuarios.mockResolvedValue([{ id: "u2", nome: "Bianca Lima" } as never]);
    await renderWithQuery(<NovoProjetoScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: /Publicando como/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "ARIA" }));
    await fireEvent.press(screen.getByRole("button", { name: "Escolher capa" }));
    expect(await screen.findByRole("button", { name: "Trocar capa" })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Título"), "Robô seguidor de linha");
    await fireEvent.changeText(screen.getByLabelText("Início (MM/AAAA)"), "03/2026");
    await fireEvent.changeText(screen.getByLabelText("Tags (separadas por vírgula)"), "Robótica");
    await fireEvent.changeText(screen.getByLabelText("Adicionar coautor"), "bia");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Adicionar Bianca Lima (pessoa)" })
    );
    await fireEvent.press(screen.getByRole("button", { name: "Publicar projeto" }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
    const payload = projetos.criar.mock.calls[0]?.[0];
    expect(payload).toEqual(
      expect.objectContaining({
        titulo: "Robô seguidor de linha",
        status: "PUBLICADO",
        urlImagem: "https://blob/capa.jpg",
        dataInicio: "2026-03-01",
        tags: ["robótica"],
        autores: [
          { entidadeId: "e-aria", autorPrincipal: true },
          { usuarioId: "u2", autorPrincipal: false },
        ],
      })
    );
    expect(payload?.slug).toMatch(/^robo-seguidor-de-linha-[0-9a-f]{8}$/);
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: "/projetos/[slug]",
      params: { slug: payload?.slug },
    });
    // A capa salva não é apagada.
    expect(projetos.removerCapa).not.toHaveBeenCalled();
  });

  it("apaga a capa anterior desta sessão ao trocar e mostra erros da imagem", async () => {
    jest
      .mocked(escolherFoto)
      .mockResolvedValueOnce({ uri: "file:///1.jpg", mimeType: "image/jpeg", nome: "1.jpg" })
      .mockResolvedValueOnce({ uri: "file:///2.jpg", mimeType: "image/jpeg", nome: "2.jpg" })
      .mockRejectedValueOnce(new FotoInvalidaError("A foto precisa ter no máximo 5 MB."));
    projetos.enviarCapa
      .mockResolvedValueOnce("https://blob/1.jpg")
      .mockResolvedValueOnce("https://blob/2.jpg");
    const { unmount } = await renderWithQuery(<NovoProjetoScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Escolher capa" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Trocar capa" }));
    await waitFor(() => expect(projetos.removerCapa).toHaveBeenCalledWith("https://blob/1.jpg"));

    await fireEvent.press(screen.getByRole("button", { name: "Trocar capa" }));
    expect(await screen.findByText("A foto precisa ter no máximo 5 MB.")).toBeTruthy();

    // Sair sem salvar apaga a capa que ficou só no formulário.
    await unmount();
    expect(projetos.removerCapa).toHaveBeenCalledWith("https://blob/2.jpg");
  });

  it("mostra o erro da API", async () => {
    projetos.criar.mockRejectedValue(new ApiError(409, { message: "Slug já existe" }));
    await renderWithQuery(<NovoProjetoScreen />);

    await fireEvent.changeText(await screen.findByLabelText("Título"), "Projeto X");
    await fireEvent.press(screen.getByRole("button", { name: "Publicar projeto" }));

    expect(await screen.findByText("Slug já existe")).toBeTruthy();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});

describe("edição", () => {
  const meu = makeProjeto({
    slug: "meu",
    titulo: "Meu projeto",
    status: "PUBLICADO",
    autores: [pessoa("u1", "Davi", true), pessoa("u3", "Carla")],
  });

  it("mostra Editar no projeto de quem pode editar", async () => {
    entidades.projeto.mockResolvedValue(meu);
    mockSearchParams.current = { slug: "meu" };
    await renderWithQuery(<ProjetoScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Editar projeto" }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/projetos/editar/[slug]",
      params: { slug: "meu" },
    });
  });

  it("esconde Editar de quem não pode e avisa sobre rascunhos", async () => {
    entidades.projeto.mockResolvedValue(
      makeProjeto({ status: "RASCUNHO", autores: [pessoa("u9", "Outra pessoa", true)] })
    );
    mockSearchParams.current = { slug: "classificador" };
    await renderWithQuery(<ProjetoScreen />);

    expect(await screen.findByText(/Rascunho: só autores/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Editar projeto" })).toBeNull();
  });

  it("salva só os campos quando os autores não mudam", async () => {
    entidades.projeto.mockResolvedValue(meu);
    mockSearchParams.current = { slug: "meu" };
    await renderWithQuery(<EditarProjetoScreen />);

    await fireEvent.changeText(await screen.findByLabelText("Título"), "Meu projeto v2");
    await fireEvent.press(screen.getByRole("button", { name: /Situação/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "Arquivado" }));
    await fireEvent.press(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(projetos.atualizar).toHaveBeenCalledWith(
      "meu",
      expect.objectContaining({ titulo: "Meu projeto v2", status: "ARQUIVADO" })
    );
    expect(projetos.atualizarAutores).not.toHaveBeenCalled();
  });

  it("troca os autores quando a lista muda", async () => {
    entidades.projeto.mockResolvedValue(meu);
    mockSearchParams.current = { slug: "meu" };
    await renderWithQuery(<EditarProjetoScreen />);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Remover Carla dos coautores" })
    );
    await fireEvent.press(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(projetos.atualizarAutores).toHaveBeenCalledWith("meu", [
        { usuarioId: "u1", autorPrincipal: true },
      ])
    );
  });

  it("mantém a pessoa principal ao editar o projeto de outra pessoa", async () => {
    entidades.projeto.mockResolvedValue(
      makeProjeto({ slug: "dela", autores: [pessoa("u3", "Carla", true), pessoa("u1", "Davi")] })
    );
    mockSearchParams.current = { slug: "dela" };
    await renderWithQuery(<EditarProjetoScreen />);

    expect(
      await screen.findByRole("button", { name: "Publicando como: Perfil de Carla" })
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Remover Davi dos coautores" }));
    await fireEvent.press(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(projetos.atualizarAutores).toHaveBeenCalledWith("dela", [
        { usuarioId: "u3", autorPrincipal: true },
      ])
    );
  });

  it("recusa quem não pode editar", async () => {
    entidades.projeto.mockResolvedValue(makeProjeto({ autores: [pessoa("u9", "Outra", true)] }));
    mockSearchParams.current = { slug: "classificador" };
    await renderWithQuery(<EditarProjetoScreen />);

    expect(await screen.findByText(/Só autores do projeto/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Salvar alterações" })).toBeNull();
  });

  it("mostra o erro da API ao salvar", async () => {
    entidades.projeto.mockResolvedValue(meu);
    projetos.atualizar.mockRejectedValue(
      new ApiError(403, { message: "Você não tem permissão para editar este projeto." })
    );
    mockSearchParams.current = { slug: "meu" };
    await renderWithQuery(<EditarProjetoScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Salvar alterações" }));

    expect(
      await screen.findByText("Você não tem permissão para editar este projeto.")
    ).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
