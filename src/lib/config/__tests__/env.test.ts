import { resolveApiUrl } from "@/lib/config/env";

describe("resolveApiUrl", () => {
  it("usa a API de produção por padrão", () => {
    expect(resolveApiUrl(undefined, false)).toBe("https://www.aquarioufpb.com/api");
    expect(resolveApiUrl("  ", false)).toBe("https://www.aquarioufpb.com/api");
  });

  it("remove barras finais", () => {
    expect(resolveApiUrl("https://exemplo.com/api///", false)).toBe("https://exemplo.com/api");
  });

  it("aceita HTTP apenas em desenvolvimento", () => {
    expect(resolveApiUrl("http://10.0.2.2:3000/api", true)).toBe("http://10.0.2.2:3000/api");
    expect(() => resolveApiUrl("http://10.0.2.2:3000/api", false)).toThrow(/HTTPS/);
  });

  it("rejeita URLs sem protocolo", () => {
    expect(() => resolveApiUrl("aquarioufpb.com/api", true)).toThrow(/inválida/);
  });
});
