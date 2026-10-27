import { ApiError, ErrorCode, getErrorMessage, isApiError } from "@/lib/api/api-error";

describe("ApiError", () => {
  it("preserva mensagem, código e erros de campo da API", () => {
    const error = new ApiError(400, {
      message: "Dados inválidos",
      code: ErrorCode.INVALID_CREDENTIALS,
      errors: [{ field: "email", message: "Obrigatório" }],
    });

    expect(error.message).toBe("Dados inválidos");
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(error.fieldErrors).toHaveLength(1);
    expect(error.isUnauthorized).toBe(false);
    expect(isApiError(error)).toBe(true);
  });

  it("usa valores padrão quando o corpo está vazio", () => {
    const error = new ApiError(401, {});

    expect(error.code).toBe(ErrorCode.UNKNOWN);
    expect(error.message).toMatch(/inesperado/);
    expect(error.isUnauthorized).toBe(true);
    expect(isApiError(new Error("x"))).toBe(false);
  });
});

describe("getErrorMessage", () => {
  it("usa a mensagem da API", () => {
    expect(getErrorMessage(new ApiError(400, { message: "Inválido" }))).toBe("Inválido");
  });

  it("informa o tempo de espera em rate limit", () => {
    const error = new ApiError(429, { message: "Muitas tentativas" }, 30);
    expect(error.isRateLimited).toBe(true);
    expect(getErrorMessage(error)).toBe("Muitas tentativas. Tente novamente em 30 segundos.");
  });

  it("usa o fallback para erros desconhecidos", () => {
    expect(getErrorMessage(new Error("x"), "Falhou")).toBe("Falhou");
    expect(getErrorMessage("x")).toMatch(/Algo deu errado/);
  });
});
