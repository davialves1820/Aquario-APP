import { api } from "@/lib/api/api-client";
import { projetosService } from "@/lib/api/services/projetos";

jest.mock("@/lib/api/api-client", () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

describe("projetosService", () => {
  beforeEach(() => jest.mocked(api.get).mockResolvedValue({ projetos: [], pagination: {} }));

  it("busca uma página do catálogo sem token", async () => {
    await projetosService.catalogo({ page: 2, limit: 20, orderBy: "titulo", order: "asc" });

    expect(api.get).toHaveBeenCalledWith("/projetos?page=2&limit=20&orderBy=titulo&order=asc", {
      auth: false,
    });
  });

  it("inclui busca e tipo quando informados", async () => {
    await projetosService.catalogo({
      page: 1,
      limit: 20,
      orderBy: "dataInicio",
      order: "desc",
      search: "visão computacional",
      tipoEntidade: "LABORATORIO",
    });

    expect(api.get).toHaveBeenCalledWith(
      "/projetos?page=1&limit=20&orderBy=dataInicio&order=desc&search=vis%C3%A3o+computacional&tipoEntidade=LABORATORIO",
      { auth: false }
    );
  });

  it("cria, edita e troca os autores", async () => {
    const autores = [{ usuarioId: "u1", autorPrincipal: true }];
    await projetosService.criar({ slug: "x" } as never);
    await projetosService.atualizar("meu projeto", { titulo: "T" } as never);
    await projetosService.atualizarAutores("meu projeto", autores);

    expect(api.post).toHaveBeenCalledWith("/projetos", { slug: "x" });
    expect(api.patch).toHaveBeenCalledWith("/projetos/meu%20projeto", { titulo: "T" });
    expect(api.put).toHaveBeenCalledWith("/projetos/meu%20projeto/autores", { autores });
  });

  it("envia a capa como multipart e devolve a URL", async () => {
    jest.mocked(api.post).mockResolvedValueOnce({ url: "https://blob/capa.jpg" });

    const url = await projetosService.enviarCapa({
      uri: "file:///c.jpg",
      mimeType: "image/jpeg",
      nome: "c.jpg",
    });

    expect(url).toBe("https://blob/capa.jpg");
    const [path, json, options] = jest.mocked(api.post).mock.calls.at(-1) ?? [];
    expect(path).toBe("/upload/projeto-image");
    expect(json).toBeUndefined();
    expect(options?.formData).toBeInstanceOf(FormData);
  });

  it("apaga uma capa não salva", async () => {
    await projetosService.removerCapa("https://blob/a b.jpg");
    expect(api.delete).toHaveBeenCalledWith(
      "/upload/projeto-image?url=https%3A%2F%2Fblob%2Fa%20b.jpg"
    );
  });

  it("busca pessoas para coautoria (com token)", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ users: [{ id: "u2", nome: "Bia" }] });

    expect(await projetosService.buscarUsuarios("bia s")).toEqual([{ id: "u2", nome: "Bia" }]);
    expect(api.get).toHaveBeenCalledWith("/usuarios?search=bia%20s&limit=10");
  });
});
