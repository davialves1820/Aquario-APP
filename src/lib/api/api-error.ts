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
  EMAIL_ALREADY_EXISTS: "EMAIL_ALREADY_EXISTS",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  RATE_LIMITED: "RATE_LIMITED",
  NETWORK_ERROR: "NETWORK_ERROR",
  UNKNOWN: "UNKNOWN",
} as const;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: ApiErrorBody["errors"];
  /** Segundos até poder tentar de novo (cabeçalho `Retry-After` em respostas 429). */
  readonly retryAfter: number | undefined;

  constructor(status: number, body: Partial<ApiErrorBody>, retryAfter?: number) {
    super(body.message ?? "Erro inesperado. Tente novamente.");
    this.name = "ApiError";
    this.status = status;
    this.code = body.code ?? ErrorCode.UNKNOWN;
    this.fieldErrors = body.errors;
    this.retryAfter = retryAfter;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

/** Mensagem amigável para exibir ao usuário a partir de qualquer erro. */
export function getErrorMessage(
  error: unknown,
  fallback = "Algo deu errado. Tente novamente."
): string {
  if (!isApiError(error)) {
    return fallback;
  }
  if (error.isRateLimited && error.retryAfter) {
    return `Muitas tentativas. Tente novamente em ${error.retryAfter} segundos.`;
  }
  return error.message;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
