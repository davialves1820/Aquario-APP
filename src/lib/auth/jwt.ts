/** Antecedência com que o token é renovado antes de expirar. */
export const REFRESH_THRESHOLD_MS = 24 * 60 * 60 * 1000;

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  return globalThis.atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "="));
}

/**
 * Lê a expiração (`exp`, em ms) do JWT sem validar a assinatura —
 * a validação é sempre responsabilidade do backend.
 */
export function getTokenExpiration(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) {
    return null;
  }
  try {
    const { exp } = JSON.parse(decodeBase64Url(payload)) as { exp?: unknown };
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/** `true` se o token expira dentro de `REFRESH_THRESHOLD_MS` (ou já expirou). */
export function shouldRefreshToken(token: string, now = Date.now()): boolean {
  const expiration = getTokenExpiration(token);
  return expiration !== null && expiration - now <= REFRESH_THRESHOLD_MS;
}
