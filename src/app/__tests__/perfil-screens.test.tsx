import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import PerfilScreen from "@/app/(tabs)/perfil";
import UsuarioScreen from "@/app/usuarios/[slug]";
import VinculosScreen from "@/app/vinculos/index";
import { MembroRow } from "@/components/entidades/membro-row";
import { ApiError } from "@/lib/api/api-error";
import { entidadesService } from "@/lib/api/services/entidades";
import { perfilService } from "@/lib/api/services/perfil";
import { escolherFoto, FotoInvalidaError } from "@/lib/perfil/foto";
import { makeEntidade } from "@/test-utils/entidades";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { makeUsuarioPublico, makeVinculo } from "@/test-utils/perfil";
import { renderWithQuery } from "@/test-utils/render";
import type { Usuario } from "@/types/usuario";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
jest.mock("@/lib/api/services/perfil", () => ({
  perfilService: {
    enviarFoto: jest.fn(),
    removerFoto: jest.fn(),
    meusVinculos: jest.fn(),
    adicionarVinculo: jest.fn(),
    encerrarVinculo: jest.fn(),
    removerVinculo: jest.fn(),
    porSlug: jest.fn(),
    vinculosDoUsuario: jest.fn(),
  },
}));
jest.mock("@/lib/api/services/entidades", () => ({ entidadesService: { list: jest.fn() } }));
jest.mock("@/lib/perfil/foto", () => {
  const actual = jest.requireActual("@/lib/perfil/foto");
  return { ...actual, escolherFoto: jest.fn() };
});

const mockAtualizarUsuario = jest.fn();
const mockState: { usuario: Usuario } = { usuario: {} as Usuario };
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({
    usuario: mockState.usuario,
    signOut: jest.fn(),
    atualizarUsuario: mockAtualizarUsuario,
  }),
}));

const servico = jest.mocked(perfilService);

function answerAlert(buttonText: string) {
  jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    buttons?.find(button => button.text === buttonText)?.onPress?.();
  });
}

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  mockSearchParams.current = {};
  mockState.usuario = {
    id: "u1",
    nome: "Maria Lima",
    email: "maria@ci.ufpb.br",
    slug: "maria",
    papelPlataforma: "USER",
    eVerificado: true,
    urlFotoPerfil: "https://blob/foto.jpg",
    centro: { id: "c1", nome: "Centro de Informática", sigla: "CI" },
    curso: { id: "k1", nome: "Ciência da Computação" },
    permissoes: [],
  };
});

describe("PerfilScreen", () => {
  it("troca a foto e atualiza o usuário da sessão", async () => {
    const foto = { uri: "file:///f.jpg", mimeType: "image/jpeg", nome: "f.jpg" };
    jest.mocked(escolherFoto).mockResolvedValueOnce(foto);
    const atualizado = { ...mockState.usuario, urlFotoPerfil: "https://blob/nova.jpg" };
    servico.enviarFoto.mockResolvedValueOnce(atualizado);
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Trocar foto" }));

    await waitFor(() => expect(mockAtualizarUsuario).toHaveBeenCalledWith(atualizado));
    expect(servico.enviarFoto).toHaveBeenCalledWith(foto);
  });

  it("não envia nada se a pessoa cancelar a escolha", async () => {
    jest.mocked(escolherFoto).mockResolvedValueOnce(null);
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Trocar foto" }));

    expect(servico.enviarFoto).not.toHaveBeenCalled();
  });

  it("abre a tela Sobre o Aquário", async () => {
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Sobre o Aquário" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/sobre");
  });

  it("mostra o motivo quando a foto é recusada", async () => {
    jest
      .mocked(escolherFoto)
      .mockRejectedValueOnce(new FotoInvalidaError("A foto precisa ter no máximo 5 MB."));
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Trocar foto" }));

    expect(await screen.findByText("A foto precisa ter no máximo 5 MB.")).toBeTruthy();
  });

  it("mostra o erro do envio", async () => {
    jest
      .mocked(escolherFoto)
      .mockResolvedValueOnce({ uri: "u", mimeType: "image/png", nome: "f.png" });
    servico.enviarFoto.mockRejectedValueOnce(
      new ApiError(400, { message: "Arquivo muito grande" })
    );
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Trocar foto" }));

    expect(await screen.findByText("Arquivo muito grande")).toBeTruthy();
  });

  it("remove a foto depois da confirmação", async () => {
    answerAlert("Remover");
    servico.removerFoto.mockResolvedValueOnce({ ...mockState.usuario, urlFotoPerfil: null });
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Remover foto" }));

    await waitFor(() => expect(mockAtualizarUsuario).toHaveBeenCalled());
  });

  it("mostra o erro ao remover a foto", async () => {
    answerAlert("Remover");
    servico.removerFoto.mockRejectedValueOnce(new ApiError(500, { message: "Falhou" }));
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Remover foto" }));

    expect(await screen.findByText("Falhou")).toBeTruthy();
  });

  it("sem foto, oferece adicionar e não remover", async () => {
    mockState.usuario = { ...mockState.usuario, urlFotoPerfil: null };
    await renderWithQuery(<PerfilScreen />);

    expect(screen.getByRole("button", { name: "Adicionar foto" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remover foto" })).toBeNull();
  });

  it("leva às entidades e ao perfil público", async () => {
    await renderWithQuery(<PerfilScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Minhas entidades" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ver meu perfil público" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/vinculos");
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/usuarios/[slug]",
      params: { slug: "maria" },
    });
  });
});

describe("VinculosScreen", () => {
  beforeEach(() => {
    jest
      .mocked(entidadesService.list)
      .mockResolvedValue([makeEntidade({ id: "e2", nome: "TAIL", slug: "tail" })]);
  });

  it("separa vínculos atuais e anteriores", async () => {
    servico.meusVinculos.mockResolvedValue([
      makeVinculo({ id: "a", cargo: { id: "c", nome: "Diretora" } }),
      makeVinculo({
        id: "b",
        entidade: {
          id: "e3",
          nome: "Liga de IA",
          slug: "liga",
          tipo: "LIGA_ACADEMICA",
          urlFoto: null,
        },
        startedAt: "2023-02-01T00:00:00Z",
        endedAt: "2024-06-01T00:00:00Z",
      }),
    ]);
    await renderWithQuery(<VinculosScreen />);

    expect(await screen.findByText("Diretora · mar 2025 – atual")).toBeTruthy();
    expect(screen.getByText("Anteriores")).toBeTruthy();
    expect(screen.getByText("Membro · fev 2023 – jun 2024")).toBeTruthy();
  });

  it("adiciona um vínculo com a entidade e o início", async () => {
    servico.meusVinculos.mockResolvedValue([]);
    servico.adicionarVinculo.mockResolvedValueOnce({});
    await renderWithQuery(<VinculosScreen />);
    await screen.findByText("Nenhum vínculo atual.");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Entidade: Selecione a entidade" })
    );
    await fireEvent.press(screen.getByText("TAIL"));
    await fireEvent.changeText(screen.getByLabelText("Início (MM/AAAA)"), "03/2025");
    await fireEvent.press(screen.getByRole("button", { name: "Adicionar vínculo" }));

    expect(await screen.findByText("Vínculo adicionado.")).toBeTruthy();
    expect(servico.adicionarVinculo).toHaveBeenCalledWith({
      entidadeId: "e2",
      startedAt: "2025-03-01",
    });
  });

  it("valida a entidade e a data", async () => {
    servico.meusVinculos.mockResolvedValue([]);
    await renderWithQuery(<VinculosScreen />);
    await screen.findByText("Nenhum vínculo atual.");

    await fireEvent.press(screen.getByRole("button", { name: "Adicionar vínculo" }));
    expect(screen.getByText("Escolha a entidade.")).toBeTruthy();

    await fireEvent.press(
      await screen.findByRole("button", { name: "Entidade: Selecione a entidade" })
    );
    await fireEvent.press(screen.getByText("TAIL"));
    await fireEvent.changeText(screen.getByLabelText("Início (MM/AAAA)"), "2025");
    await fireEvent.press(screen.getByRole("button", { name: "Adicionar vínculo" }));
    expect(screen.getByText(/formato MM\/AAAA/)).toBeTruthy();
    expect(servico.adicionarVinculo).not.toHaveBeenCalled();
  });

  it("mostra o erro da API ao adicionar (ex.: já é membro)", async () => {
    servico.meusVinculos.mockResolvedValue([]);
    servico.adicionarVinculo.mockRejectedValueOnce(
      new ApiError(409, {
        code: "ALREADY_MEMBER",
        message: "Este usuário já é membro ativo desta entidade",
      })
    );
    await renderWithQuery(<VinculosScreen />);
    await screen.findByText("Nenhum vínculo atual.");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Entidade: Selecione a entidade" })
    );
    await fireEvent.press(screen.getByText("TAIL"));
    await fireEvent.changeText(screen.getByLabelText("Início (MM/AAAA)"), "03/2025");
    await fireEvent.press(screen.getByRole("button", { name: "Adicionar vínculo" }));

    expect(await screen.findByText("Este usuário já é membro ativo desta entidade")).toBeTruthy();
  });

  it("encerra e remove vínculos com confirmação", async () => {
    answerAlert("Encerrar");
    servico.meusVinculos.mockResolvedValue([makeVinculo()]);
    servico.encerrarVinculo.mockResolvedValue({});
    await renderWithQuery(<VinculosScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Encerrar vínculo com ARIA" }));
    await waitFor(() =>
      expect(servico.encerrarVinculo).toHaveBeenCalledWith("v1", expect.any(String))
    );

    answerAlert("Remover");
    servico.removerVinculo.mockRejectedValueOnce(new ApiError(500, { message: "Erro ao remover" }));
    await fireEvent.press(screen.getByRole("button", { name: "Remover vínculo com ARIA" }));
    expect(await screen.findByText("Erro ao remover")).toBeTruthy();
  });

  it("mostra o erro ao carregar e tenta de novo", async () => {
    servico.meusVinculos.mockRejectedValueOnce(new ApiError(500, { message: "Indisponível" }));
    await renderWithQuery(<VinculosScreen />);

    expect(await screen.findByText("Indisponível")).toBeTruthy();
    servico.meusVinculos.mockResolvedValueOnce([]);
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Nenhum vínculo atual.")).toBeTruthy();
  });
});

describe("UsuarioScreen", () => {
  it("mostra o perfil público com vínculos e abre a entidade", async () => {
    mockSearchParams.current = { slug: "maria" };
    servico.porSlug.mockResolvedValue(makeUsuarioPublico());
    servico.vinculosDoUsuario.mockResolvedValue([
      makeVinculo(),
      makeVinculo({ id: "b", endedAt: "2025-10-01T00:00:00Z", startedAt: "2024-01-01T00:00:00Z" }),
    ]);
    await renderWithQuery(<UsuarioScreen />);

    expect(await screen.findByText("Maria Lima")).toBeTruthy();
    expect(screen.getByText("Ciência da Computação · CI")).toBeTruthy();
    expect(await screen.findByText("Participações anteriores")).toBeTruthy();
    expect(servico.vinculosDoUsuario).toHaveBeenCalledWith("u1");

    await fireEvent.press(screen.getAllByRole("link")[0]!);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/entidades/[slug]",
      params: { slug: "aria" },
    });
  });

  it("indica perfil sem vínculos", async () => {
    mockSearchParams.current = { slug: "maria" };
    servico.porSlug.mockResolvedValue(makeUsuarioPublico());
    servico.vinculosDoUsuario.mockResolvedValue([]);
    await renderWithQuery(<UsuarioScreen />);

    expect(await screen.findByText("Sem vínculos com entidades.")).toBeTruthy();
  });

  it("trata perfil inexistente e erro de rede", async () => {
    mockSearchParams.current = { slug: "ninguem" };
    servico.porSlug.mockRejectedValueOnce(new ApiError(404, {}));
    const { unmount } = await renderWithQuery(<UsuarioScreen />);
    expect(await screen.findByText("Perfil não encontrado.")).toBeTruthy();
    await unmount();

    servico.porSlug.mockRejectedValueOnce(
      new ApiError(0, { message: "Sem conexão com o servidor." })
    );
    await renderWithQuery(<UsuarioScreen />);
    expect(await screen.findByText("Sem conexão com o servidor.")).toBeTruthy();
    servico.porSlug.mockResolvedValueOnce(makeUsuarioPublico());
    servico.vinculosDoUsuario.mockResolvedValueOnce([]);
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Maria Lima")).toBeTruthy();
  });
});

describe("MembroRow", () => {
  const membro = {
    id: "m1",
    papel: "MEMBRO" as const,
    startedAt: null,
    endedAt: null,
    cargo: null,
    usuario: { id: "u1", nome: "Maria Lima", slug: "maria", urlFotoPerfil: null, curso: null },
  };

  it("abre o perfil quando a pessoa tem slug", async () => {
    await renderWithQuery(<MembroRow membro={membro} />);

    await fireEvent.press(screen.getByRole("link", { name: "Maria Lima" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/usuarios/[slug]",
      params: { slug: "maria" },
    });
  });

  it("não vira link sem slug", async () => {
    await renderWithQuery(
      <MembroRow membro={{ ...membro, usuario: { ...membro.usuario, slug: null } }} />
    );

    expect(screen.queryByRole("link")).toBeNull();
  });
});
