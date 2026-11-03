import { api } from "@/lib/api/api-client";
import { pushService } from "@/lib/api/services/push";

jest.mock("@/lib/api/api-client", () => ({
  api: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const token = "ExponentPushToken[abc]";
const rota = `/usuarios/me/push-dispositivos?token=${encodeURIComponent(token)}`;

afterEach(() => jest.clearAllMocks());

describe("pushService", () => {
  it("lê, registra e remove o aparelho com o token codificado", async () => {
    await pushService.get(token);
    expect(api.get).toHaveBeenCalledWith(rota);

    const input = {
      token,
      plataforma: "android" as const,
      preferencias: { prazos: true, vagas: false, entidades: false },
    };
    await pushService.register(input);
    expect(api.put).toHaveBeenCalledWith("/usuarios/me/push-dispositivos", input);

    await pushService.remove(token);
    expect(api.delete).toHaveBeenCalledWith(rota);
  });
});
