import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import CadastroScreen from "@/app/(auth)/cadastro";
import EsqueciSenhaScreen from "@/app/(auth)/esqueci-senha";
import LoginScreen from "@/app/(auth)/login";
import VerificarEmailScreen from "@/app/(auth)/verificar-email";
import { ApiError } from "@/lib/api/api-error";
import { academicoService } from "@/lib/api/services/academico";
import { authService } from "@/lib/api/services/auth";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));

const mockSignIn = jest.fn();
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ signIn: mockSignIn }),
}));

jest.mock("@/lib/api/services/auth", () => ({
  authService: { register: jest.fn(), forgotPassword: jest.fn(), resendVerification: jest.fn() },
}));
jest.mock("@/lib/api/services/academico", () => ({
  academicoService: { centros: jest.fn(), cursos: jest.fn() },
}));

const mockedAuth = jest.mocked(authService);
const mockedAcademico = jest.mocked(academicoService);

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams.current = {};
});

describe("LoginScreen", () => {
  async function fillAndSubmit(email: string, senha: string) {
    await fireEvent.changeText(screen.getByLabelText("E-mail"), email);
    await fireEvent.changeText(screen.getByLabelText("Senha"), senha);
    await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));
  }

  it("valida os campos antes de enviar", async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByText("Informe seu e-mail.")).toBeTruthy();
    expect(screen.getByText("Informe sua senha.")).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it("entra com e-mail normalizado", async () => {
    mockSignIn.mockResolvedValueOnce(undefined);
    await render(<LoginScreen />);

    await fillAndSubmit(" Maria@CI.UFPB.br", "senha");

    expect(mockSignIn).toHaveBeenCalledWith("maria@ci.ufpb.br", "senha");
  });

  it("mostra o erro da API, incluindo rate limit", async () => {
    mockSignIn.mockRejectedValueOnce(new ApiError(429, { message: "Muitas tentativas" }, 20));
    await render(<LoginScreen />);

    await fillAndSubmit("maria@ci.ufpb.br", "senha");

    expect(await screen.findByText(/Tente novamente em 20 segundos/)).toBeTruthy();
  });

  it("avisa quando não há conexão", async () => {
    mockSignIn.mockRejectedValueOnce(
      new ApiError(0, {
        code: "NETWORK_ERROR",
        message: "Sem conexão com o servidor. Verifique sua internet.",
      })
    );
    await render(<LoginScreen />);

    await fillAndSubmit("maria@ci.ufpb.br", "senha");

    expect(
      await screen.findByText("Sem conexão com o servidor. Verifique sua internet.")
    ).toBeTruthy();
  });

  it("leva à verificação quando o e-mail não foi confirmado", async () => {
    mockSignIn.mockRejectedValueOnce(new ApiError(401, { code: "EMAIL_NOT_VERIFIED" }));
    await render(<LoginScreen />);

    await fillAndSubmit("maria@ci.ufpb.br", "senha");

    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: "/verificar-email",
        params: { email: "maria@ci.ufpb.br" },
      })
    );
  });

  it("navega para cadastro e recuperação de senha", async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
    await fireEvent.press(screen.getByRole("button", { name: "Esqueci minha senha" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/cadastro");
    expect(mockRouter.push).toHaveBeenCalledWith("/esqueci-senha");
  });
});

describe("EsqueciSenhaScreen", () => {
  it("valida o e-mail e envia o link", async () => {
    mockedAuth.forgotPassword.mockResolvedValueOnce({
      message: "Se o email estiver cadastrado...",
    });
    await render(<EsqueciSenhaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Enviar link" }));
    expect(screen.getByText("Informe seu e-mail.")).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText("E-mail"), "maria@ci.ufpb.br");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar link" }));

    expect(await screen.findByText("Se o email estiver cadastrado...")).toBeTruthy();
    expect(mockedAuth.forgotPassword).toHaveBeenCalledWith("maria@ci.ufpb.br");
    expect(screen.getByRole("button", { name: "Reenviar link" })).toBeTruthy();
  });

  it("mostra erro de rede", async () => {
    mockedAuth.forgotPassword.mockRejectedValueOnce(
      new ApiError(0, { message: "Sem conexão com o servidor." })
    );
    await render(<EsqueciSenhaScreen />);

    await fireEvent.changeText(screen.getByLabelText("E-mail"), "maria@ci.ufpb.br");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar link" }));

    expect(await screen.findByText("Sem conexão com o servidor.")).toBeTruthy();
  });
});

describe("VerificarEmailScreen", () => {
  it("reenvia o e-mail de verificação", async () => {
    mockSearchParams.current = { email: "maria@ci.ufpb.br" };
    mockedAuth.resendVerification.mockResolvedValueOnce({ message: "E-mail reenviado." });
    await render(<VerificarEmailScreen />);

    expect(screen.getByText("maria@ci.ufpb.br")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Reenviar e-mail" }));

    expect(await screen.findByText("E-mail reenviado.")).toBeTruthy();
    expect(mockedAuth.resendVerification).toHaveBeenCalledWith("maria@ci.ufpb.br");
  });

  it("mostra erro ao reenviar e volta ao login", async () => {
    mockSearchParams.current = { email: "maria@ci.ufpb.br" };
    mockedAuth.resendVerification.mockRejectedValueOnce(new ApiError(500, { message: "Erro" }));
    await render(<VerificarEmailScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar e-mail" }));
    expect(await screen.findByText("Erro")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Ir para o login" }));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/login");
  });

  it("sem e-mail, não oferece reenvio", async () => {
    await render(<VerificarEmailScreen />);

    expect(screen.queryByRole("button", { name: "Reenviar e-mail" })).toBeNull();
  });
});

describe("CadastroScreen", () => {
  beforeEach(() => {
    mockedAcademico.centros.mockResolvedValue([
      { id: "c1", nome: "Centro de Informática", sigla: "CI", campusId: "x" },
    ]);
    mockedAcademico.cursos.mockResolvedValue([
      { id: "k1", nome: "Ciência da Computação", centroId: "c1" },
    ]);
  });

  async function fillForm(email = "maria@academico.ufpb.br") {
    await fireEvent.changeText(screen.getByLabelText("Nome completo"), "Maria Silva");
    await fireEvent.changeText(screen.getByLabelText("E-mail institucional"), email);
    await fireEvent.changeText(screen.getByLabelText("Senha"), "senha-forte");
    await fireEvent.changeText(screen.getByLabelText("Confirmar senha"), "senha-forte");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Centro: Selecione seu centro" })
    );
    await fireEvent.press(screen.getByText("CI — Centro de Informática"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Curso: Selecione seu curso" })
    );
    await fireEvent.press(screen.getByText("Ciência da Computação"));
  }

  it("leva à política de privacidade", async () => {
    await renderWithQuery(<CadastroScreen />);

    await fireEvent.press(screen.getByRole("link", { name: "Política de privacidade" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      "https://www.aquarioufpb.com/privacidade"
    );
  });

  it("valida o formulário", async () => {
    await renderWithQuery(<CadastroScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));

    expect(screen.getByText("Nome deve ter pelo menos 2 caracteres.")).toBeTruthy();
    expect(screen.getByText("Selecione seu centro.")).toBeTruthy();
    expect(mockedAuth.register).not.toHaveBeenCalled();
  });

  it("cadastra e leva à verificação de e-mail", async () => {
    mockedAuth.register.mockResolvedValueOnce({
      message: "ok",
      usuarioId: "u1",
      verificado: false,
    });
    await renderWithQuery(<CadastroScreen />);

    await fillForm();
    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({
        pathname: "/verificar-email",
        params: { email: "maria@academico.ufpb.br" },
      })
    );
    expect(mockedAuth.register).toHaveBeenCalledWith({
      nome: "Maria Silva",
      email: "maria@academico.ufpb.br",
      senha: "senha-forte",
      centroId: "c1",
      cursoId: "k1",
    });
  });

  it("entra direto quando o backend já verifica a conta", async () => {
    mockedAuth.register.mockResolvedValueOnce({ message: "ok", usuarioId: "u1", verificado: true });
    await renderWithQuery(<CadastroScreen />);

    await fillForm();
    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() =>
      expect(mockSignIn).toHaveBeenCalledWith("maria@academico.ufpb.br", "senha-forte")
    );
  });

  it("mostra e-mail já cadastrado no campo e outros erros no formulário", async () => {
    mockedAuth.register
      .mockRejectedValueOnce(
        new ApiError(409, {
          code: "EMAIL_ALREADY_EXISTS",
          message: "Este email já está cadastrado",
        })
      )
      .mockRejectedValueOnce(new ApiError(500, { message: "Erro no servidor" }));
    await renderWithQuery(<CadastroScreen />);
    await fillForm();

    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByText("Este email já está cadastrado")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByText("Erro no servidor")).toBeTruthy();
  });

  it("avisa quando os centros não carregam", async () => {
    mockedAcademico.centros.mockRejectedValueOnce(new ApiError(0, {}));
    await renderWithQuery(<CadastroScreen />);

    expect(await screen.findByText("Não foi possível carregar os centros.")).toBeTruthy();
  });
});
