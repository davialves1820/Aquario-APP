import { ApiError, ErrorCode, isApiError } from "@/lib/api/api-error";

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
