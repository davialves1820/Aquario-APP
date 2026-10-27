import { tokenStorage } from "@/lib/auth/token-storage";

describe("tokenStorage", () => {
  it("salva, lê e remove o token no armazenamento seguro", async () => {
    await expect(tokenStorage.get()).resolves.toBeNull();

    await tokenStorage.set("jwt");
    await expect(tokenStorage.get()).resolves.toBe("jwt");

    await tokenStorage.clear();
    await expect(tokenStorage.get()).resolves.toBeNull();
  });
});
