const toBase64Url = (value: object) =>
  globalThis.btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** JWT falso (sem assinatura válida) com o payload informado. */
export function makeToken(payload: object): string {
  return `${toBase64Url({ alg: "HS256", typ: "JWT" })}.${toBase64Url(payload)}.assinatura`;
}
