import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "aquario.auth.token";

/**
 * Persistência do JWT no armazenamento seguro do sistema (Keystore no Android).
 * Nenhuma credencial do SIGAA é armazenada no aparelho — apenas o token do Aquário.
 *
 * No web (usado só para pré-visualização durante o desenvolvimento) não há
 * SecureStore; o token fica no localStorage.
 */
const webStorage = {
  get: () => Promise.resolve(globalThis.localStorage?.getItem(TOKEN_KEY) ?? null),
  set: (token: string) => Promise.resolve(globalThis.localStorage?.setItem(TOKEN_KEY, token)),
  clear: () => Promise.resolve(globalThis.localStorage?.removeItem(TOKEN_KEY)),
};

const nativeStorage = {
  get: (): Promise<string | null> => SecureStore.getItemAsync(TOKEN_KEY),
  set: (token: string): Promise<void> => SecureStore.setItemAsync(TOKEN_KEY, token),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(TOKEN_KEY),
};

export const tokenStorage = Platform.OS === "web" ? webStorage : nativeStorage;
