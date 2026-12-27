import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import EditarPerfilScreen from "@/app/editar-perfil";
import { ApiError } from "@/lib/api/api-error";
import { academicoService } from "@/lib/api/services/academico";
import { perfilService } from "@/lib/api/services/perfil";
import { mockRouter } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";
import type { Usuario } from "@/types/usuario";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("@/lib/api/services/perfil", () => ({ perfilService: { editar: jest.fn() } }));
jest.mock("@/lib/api/services/academico", () => ({
  academicoService: { centros: jest.fn(), cursos: jest.fn() },
}));

const mockUsuario: Usuario = {
  id: "u1",
  nome: "Maria Lima",
  email: "maria@ci.ufpb.br",
  slug: "maria",
  papelPlataforma: "USER",
  eVerificado: true,
  urlFotoPerfil: null,
  centro: { id: "ci", nome: "Centro de Informática", sigla: "CI" },
  curso: { id: "cc", nome: "Ciência da Computação" },
  permissoes: [],
};
const mockAtualizarUsuario = jest.fn();
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: mockUsuario, atualizarUsuario: mockAtualizarUsuario }),
}));

const editar = jest.mocked(perfilService.editar);

beforeEach(() => {
  jest.clearAllMocks();
  // Descarta respostas `Once` que um teste não consumiu, para não vazarem para o seguinte.
  editar.mockReset();
  jest
    .mocked(academicoService.centros)
    .mockResolvedValue([
      mockUsuario.centro,
      { id: "ct", nome: "Centro de Tecnologia", sigla: "CT" },
    ] as never);
  jest
    .mocked(academicoService.cursos)
    .mockImplementation((centroId: string) =>
      Promise.resolve(
        (centroId === "ci"
          ? [mockUsuario.curso, { id: "ec", nome: "Engenharia de Computação" }]
          : [{ id: "civil", nome: "Engenharia Civil" }]) as never
      )
    );
});

async function escolher(campo: RegExp, opcao: string) {
  // Enquanto a lista carrega o campo fica desativado e ignora o toque.
  await waitFor(() => expect(screen.getByRole("button", { name: campo })).toBeEnabled());
  await fireEvent.press(screen.getByRole("button", { name: campo }));
  await fireEvent.press(await screen.findByText(opcao));
}

const salvar = () => fireEvent.press(screen.getByRole("button", { name: "Salvar" }));

describe("EditarPerfilScreen", () => {
  it("troca o curso enviando só o que mudou e atualiza a sessão", async () => {
    const atualizado = { ...mockUsuario, curso: { id: "ec", nome: "Engenharia de Computação" } };
    editar.mockResolvedValueOnce(atualizado);
    await renderWithQuery(<EditarPerfilScreen />);
    await waitFor(() => expect(academicoService.cursos).toHaveBeenCalledWith("ci"));

    await escolher(/^Curso: Ciência/, "Engenharia de Computação");
    await salvar();

    await waitFor(() => expect(mockAtualizarUsuario).toHaveBeenCalledWith(atualizado));
    expect(editar).toHaveBeenCalledWith({ cursoId: "ec" });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it("trocar de centro obriga a escolher o curso", async () => {
    await renderWithQuery(<EditarPerfilScreen />);
    await waitFor(() => expect(academicoService.centros).toHaveBeenCalled());

    await escolher(/^Centro: CI/, "CT — Centro de Tecnologia");
    await salvar();

    expect(await screen.findByText("Selecione seu curso.")).toBeTruthy();
    expect(editar).not.toHaveBeenCalled();
  });

  it("não salva sem mudança", async () => {
    await renderWithQuery(<EditarPerfilScreen />);
    await salvar();
    expect(editar).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError(405, {}), /peça a correção em aquarioufpb@gmail.com/],
    [new ApiError(409, { message: "Seu curso vem do SIGAA conectado." }), /vem do SIGAA conectado/],
  ])("explica por que não salvou (%#)", async (erro, texto) => {
    editar.mockRejectedValueOnce(erro);
    await renderWithQuery(<EditarPerfilScreen />);

    await fireEvent.changeText(screen.getByLabelText("Nome"), "Maria Lima Souza");
    await salvar();

    expect(await screen.findByText(texto)).toBeTruthy();
    expect(editar).toHaveBeenCalledWith({ nome: "Maria Lima Souza" });
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
