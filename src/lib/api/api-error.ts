/** Formato de erro padrão da API (`ApiErrorBody` no repositório web). */
export type ApiErrorBody = {
  message: string;
  code: string;
  errors?: { field: string; message: string }[];
};

/** Códigos usados pelo app; a lista completa está em `src/lib/shared/errors` no web. */
export const ErrorCode = {
  UNAUTHORIZED: "UNAUTHORIZED",
  TOKEN_MISSING: "TOKEN_MISSING",
  TOKEN_INVALID: "TOKEN_INVALID",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  RATE_LIMITED: "RATE_LIMITED",
  NETWORK_ERROR: "NETWORK_ERROR",
  UNKNOWN: "UNKNOWN",
} as const;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: ApiErrorBody["errors"];

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message ?? "Erro inesperado. Tente novamente.");
    this.name = "ApiError";
    this.status = status;
    this.code = body.code ?? ErrorCode.UNKNOWN;
    this.fieldErrors = body.errors;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
