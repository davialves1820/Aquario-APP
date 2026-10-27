import { makeToken } from "@/test-utils/jwt";
import { getTokenExpiration, REFRESH_THRESHOLD_MS, shouldRefreshToken } from "@/lib/auth/jwt";

describe("jwt", () => {
  const now = Date.UTC(2026, 10, 1);

  it("lê a expiração em milissegundos", () => {
    expect(getTokenExpiration(makeToken({ sub: "u1", exp: 1_800_000_000 }))).toBe(
      1_800_000_000_000
    );
  });

  it("retorna null para tokens malformados ou sem exp", () => {
    expect(getTokenExpiration("invalido")).toBeNull();
    expect(getTokenExpiration("a.!!!.c")).toBeNull();
    expect(getTokenExpiration(makeToken({ sub: "u1" }))).toBeNull();
  });

  it("indica renovação quando falta menos que o limite para expirar", () => {
    const expSoon = (now + REFRESH_THRESHOLD_MS - 1000) / 1000;
    const expLater = (now + REFRESH_THRESHOLD_MS * 3) / 1000;

    expect(shouldRefreshToken(makeToken({ exp: expSoon }), now)).toBe(true);
    expect(shouldRefreshToken(makeToken({ exp: expLater }), now)).toBe(false);
    expect(shouldRefreshToken("invalido", now)).toBe(false);
  });
});
