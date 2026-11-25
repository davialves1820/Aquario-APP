import { api } from "@/lib/api/api-client";
import { perfilService } from "@/lib/api/services/perfil";

jest.mock("@/lib/api/api-client", () => ({
  api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

describe("perfilService", () => {
  it("envia a foto como multipart no campo file", async () => {
    await perfilService.enviarFoto({ uri: "file:///f.jpg", mimeType: "image/jpeg", nome: "f.jpg" });

    const [path, json, options] = jest.mocked(api.post).mock.calls[0] ?? [];
    expect(path).toBe("/upload/photo");
    expect(json).toBeUndefined();
    expect(options?.formData).toBeInstanceOf(FormData);
  });

  it("remove a foto", async () => {
    await perfilService.removerFoto();
    expect(api.delete).toHaveBeenCalledWith("/usuarios/me/photo");
  });

  it("gerencia os próprios vínculos", async () => {
    await perfilService.meusVinculos();
    await perfilService.adicionarVinculo({ entidadeId: "e1", startedAt: "2025-03-01" });
    await perfilService.encerrarVinculo("v1", "2026-11-25T00:00:00Z");
    await perfilService.removerVinculo("v1");

    expect(api.get).toHaveBeenCalledWith("/usuarios/me/membros");
    expect(api.post).toHaveBeenCalledWith("/usuarios/me/membros", {
      entidadeId: "e1",
      startedAt: "2025-03-01",
      papel: "MEMBRO",
    });
    expect(api.put).toHaveBeenCalledWith("/usuarios/me/membros/v1", {
      endedAt: "2026-11-25T00:00:00Z",
    });
    expect(api.delete).toHaveBeenCalledWith("/usuarios/me/membros/v1");
  });

  it("lê perfis públicos sem token", async () => {
    await perfilService.porSlug("maria");
    await perfilService.vinculosDoUsuario("u1");

    expect(api.get).toHaveBeenCalledWith("/usuarios/slug/maria", { auth: false });
    expect(api.get).toHaveBeenCalledWith("/usuarios/u1/membros", { auth: false });
  });
});
