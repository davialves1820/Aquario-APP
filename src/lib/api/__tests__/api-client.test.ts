import { api, configureApiClient } from "@/lib/api/api-client";
import { ApiError, ErrorCode } from "@/lib/api/api-error";

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;

function respond(status: number, body?: unknown, headers?: Record<string, string>) {
  return Promise.resolve(
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers })
  );
}

function lastRequest() {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, init, headers: new Headers(init.headers) };
}

describe("api client", () => {
  const onUnauthorized = jest.fn();
  let token: string | null = "jwt-123";

  beforeEach(() => {
    fetchMock.mockReset();
    onUnauthorized.mockReset();
    token = "jwt-123";
    configureApiClient({
      baseUrl: "https://api.teste",
      getToken: () => token,
      onUnauthorized,
    });
  });

  it("envia multipart sem forçar o Content-Type", async () => {
    fetchMock.mockReturnValueOnce(respond(200, {}));
    const formData = new FormData();
    formData.append("file", "conteudo");

    await api.post("/upload/photo", undefined, { formData });

    const { init, headers } = lastRequest();
    expect(init.body).toBe(formData);
    expect(headers.get("Content-Type")).toBeNull();
    expect(headers.get("Authorization")).toBe("Bearer jwt-123");
  });

  it("envia JSON e o token de sessão", async () => {
    fetchMock.mockReturnValueOnce(respond(200, { ok: true }));

    await expect(api.post("/recurso", { a: 1 })).resolves.toEqual({ ok: true });

    const { url, init, headers } = lastRequest();
    expect(url).toBe("https://api.teste/recurso");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"a":1}');
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer jwt-123");
  });

  it("omite o token quando auth=false", async () => {
    fetchMock.mockReturnValueOnce(respond(200, {}));

    await api.get("/publico", { auth: false });

    expect(lastRequest().headers.get("Authorization")).toBeNull();
  });

  it("suporta respostas vazias e não-JSON", async () => {
    fetchMock.mockReturnValueOnce(respond(204));
    await expect(api.delete("/x")).resolves.toBeUndefined();

    fetchMock.mockReturnValueOnce(Promise.resolve(new Response("texto", { status: 200 })));
    await expect(api.put("/x", {})).resolves.toBe("texto");

    fetchMock.mockReturnValueOnce(respond(200, {}));
    await api.patch("/x");
    expect(lastRequest().init.body).toBeUndefined();
  });

  it("converte erros da API em ApiError", async () => {
    fetchMock.mockReturnValueOnce(respond(404, { message: "Não encontrado", code: "NOT_FOUND" }));

    await expect(api.get("/x")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Não encontrado",
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("encerra a sessão em 401 com token", async () => {
    fetchMock.mockReturnValueOnce(
      respond(401, { message: "Token inválido", code: "TOKEN_INVALID" })
    );

    await expect(api.get("/x")).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("não encerra a sessão em 401 sem token (ex.: login)", async () => {
    token = null;
    fetchMock.mockReturnValueOnce(respond(401, "erro"));

    await expect(api.get("/x")).rejects.toMatchObject({ code: ErrorCode.UNKNOWN });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("lê o Retry-After de respostas 429", async () => {
    fetchMock.mockReturnValueOnce(
      respond(429, { message: "Muitas tentativas", code: "RATE_LIMITED" }, { "Retry-After": "42" })
    );

    await expect(api.post("/auth/login", {})).rejects.toMatchObject({
      status: 429,
      retryAfter: 42,
    });
  });

  it("sinaliza falhas de rede", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));

    await expect(api.get("/x")).rejects.toMatchObject({
      status: 0,
      code: ErrorCode.NETWORK_ERROR,
    });
  });
});
