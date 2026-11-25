import { ApiError, ErrorCode, type ApiErrorBody } from "@/lib/api/api-error";
import { env } from "@/lib/config/env";

export type RequestOptions = Omit<RequestInit, "body"> & {
  /** Corpo serializado como JSON. */
  json?: unknown;
  /** Corpo multipart (upload de arquivos); o `Content-Type` com boundary fica por conta do fetch. */
  formData?: FormData;
  /** Envia o token de sessão no cabeçalho Authorization (padrão: true). */
  auth?: boolean;
};

type ClientConfig = {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
};

let config: ClientConfig = {
  baseUrl: env.apiUrl,
  getToken: () => null,
  onUnauthorized: () => {},
};

/** Conecta o cliente à sessão (chamado pelo AuthProvider). */
export function configureApiClient(partial: Partial<ClientConfig>) {
  config = { ...config, ...partial };
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Requisição JSON à API do Aquário. Lança `ApiError` em respostas não-2xx. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, formData, auth = true, headers, ...init } = options;
  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");

  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const token = auth ? config.getToken() : null;
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}${path}`, {
      ...init,
      headers: finalHeaders,
      body: formData ?? (json === undefined ? undefined : JSON.stringify(json)),
    });
  } catch (_error) {
    throw new ApiError(0, {
      code: ErrorCode.NETWORK_ERROR,
      message: "Sem conexão com o servidor. Verifique sua internet.",
    });
  }

  const body = await parseBody(response);

  if (!response.ok) {
    if (response.status === 401 && token) {
      config.onUnauthorized();
    }
    const errorBody = typeof body === "object" && body !== null ? (body as ApiErrorBody) : {};
    const retryAfter = Number(response.headers.get("Retry-After")) || undefined;
    throw new ApiError(response.status, errorBody, retryAfter);
  }

  return body as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", json }),
  put: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", json }),
  patch: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", json }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
