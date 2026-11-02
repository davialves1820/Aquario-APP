import AsyncStorage from "@react-native-async-storage/async-storage";

export const RECENTES_KEY = "aquario.buscas-recentes.v1";
const MAX_RECENTES = 8;

/** Termo mais recente primeiro, sem repetir (ignorando maiúsculas) e com no máximo 8 itens. */
export function addRecente(lista: readonly string[], termo: string): string[] {
  const limpo = termo.trim();
  if (!limpo) {
    return [...lista];
  }
  const resto = lista.filter(item => item.toLowerCase() !== limpo.toLowerCase());
  return [limpo, ...resto].slice(0, MAX_RECENTES);
}

export async function loadRecentes(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENTES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function saveRecentes(lista: readonly string[]): Promise<void> {
  if (lista.length) {
    await AsyncStorage.setItem(RECENTES_KEY, JSON.stringify(lista));
  } else {
    await AsyncStorage.removeItem(RECENTES_KEY);
  }
}
