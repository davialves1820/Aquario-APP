import AsyncStorage from "@react-native-async-storage/async-storage";

import { RECENTES_KEY, addRecente, loadRecentes, saveRecentes } from "@/lib/busca/recentes";

afterEach(() => AsyncStorage.clear());

describe("buscas recentes", () => {
  it("põe o termo mais recente primeiro, sem repetir e com limite", () => {
    expect(addRecente(["aria", "ci 312"], " ARIA ")).toEqual(["ARIA", "ci 312"]);
    expect(addRecente(["a"], "  ")).toEqual(["a"]);
    const muitos = Array.from({ length: 8 }, (_, i) => `t${i}`);
    expect(addRecente(muitos, "novo")).toHaveLength(8);
    expect(addRecente(muitos, "novo")[0]).toBe("novo");
  });

  it("salva, carrega e apaga do aparelho", async () => {
    await saveRecentes(["aria", "vagas"]);
    await expect(loadRecentes()).resolves.toEqual(["aria", "vagas"]);

    await saveRecentes([]);
    await expect(AsyncStorage.getItem(RECENTES_KEY)).resolves.toBeNull();
  });

  it("ignora conteúdo inválido", async () => {
    await AsyncStorage.setItem(RECENTES_KEY, "{quebrado");
    await expect(loadRecentes()).resolves.toEqual([]);
    await AsyncStorage.setItem(RECENTES_KEY, JSON.stringify(["ok", 3, null]));
    await expect(loadRecentes()).resolves.toEqual(["ok"]);
  });
});
