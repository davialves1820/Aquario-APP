// Use o host com "www": `aquarioufpb.com` responde com redirect 307 para ele, e o
// fetch descarta o cabeçalho Authorization em redirects entre hosts diferentes.
const DEFAULT_API_URL = "https://www.aquarioufpb.com/api";

/**
 * Resolve a URL base da API.
 *
 * Em builds de release o tráfego deve ser somente HTTPS (requisito não
 * funcional do TAP); HTTP só é aceito em desenvolvimento, para apontar
 * para uma instância local do backend.
 */
export function resolveApiUrl(raw: string | undefined, isDev: boolean): string {
  const url = (raw?.trim() || DEFAULT_API_URL).replace(/\/+$/, "");

  if (!/^https?:\/\//.test(url)) {
    throw new Error(`EXPO_PUBLIC_API_URL inválida: "${url}"`);
  }
  if (!isDev && !url.startsWith("https://")) {
    throw new Error("EXPO_PUBLIC_API_URL deve usar HTTPS fora do modo de desenvolvimento");
  }
  return url;
}

export const env = {
  apiUrl: resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__),
} as const;
