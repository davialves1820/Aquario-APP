import { fireEvent, screen } from "@testing-library/react-native";

import NotificacoesScreen from "@/app/notificacoes";
import { pushService } from "@/lib/api/services/push";
import { obterTokenPush, pushDisponivel } from "@/lib/notifications/push";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("@/lib/api/services/push", () => ({
  pushService: { get: jest.fn(), register: jest.fn(), remove: jest.fn() },
}));
jest.mock("@/lib/notifications/push", () => ({
  ...jest.requireActual("@/lib/notifications/push"),
  pushDisponivel: jest.fn(),
  obterTokenPush: jest.fn(),
  plataformaAtual: () => "android",
}));

beforeEach(() => jest.clearAllMocks());

describe("NotificacoesScreen", () => {
  it("começa com tudo desligado e registra ao ligar uma categoria", async () => {
    jest.mocked(pushDisponivel).mockReturnValue(true);
    jest.mocked(obterTokenPush).mockResolvedValue({ ok: true, token: "ExponentPushToken[a]" });
    jest.mocked(pushService.register).mockResolvedValue({
      registrado: true,
      preferencias: { prazos: false, vagas: true, entidades: false },
    });
    await renderWithQuery(<NotificacoesScreen />);

    const vagas = await screen.findByLabelText("Novas vagas");
    expect(vagas.props.value).toBe(false);
    await fireEvent(vagas, "valueChange", true);

    expect(pushService.register).toHaveBeenCalledWith({
      token: "ExponentPushToken[a]",
      plataforma: "android",
      preferencias: { prazos: false, vagas: true, entidades: false },
    });
  });

  it("explica e desativa quando o build não tem push", async () => {
    jest.mocked(pushDisponivel).mockReturnValue(false);
    await renderWithQuery(<NotificacoesScreen />);

    expect(screen.getByText(/ainda não estão disponíveis nesta versão/)).toBeTruthy();
    expect(screen.getByLabelText("Prazos acadêmicos").props.disabled).toBe(true);
  });

  it("mostra o motivo quando não dá para ativar", async () => {
    jest.mocked(pushDisponivel).mockReturnValue(true);
    jest.mocked(obterTokenPush).mockResolvedValue({ ok: false, motivo: "sem-permissao" });
    await renderWithQuery(<NotificacoesScreen />);

    await fireEvent(await screen.findByLabelText("Prazos acadêmicos"), "valueChange", true);

    expect(await screen.findByText(/Permita as notificações do Aquário/)).toBeTruthy();
  });
});
