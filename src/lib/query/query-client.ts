import NetInfo from "@react-native-community/netinfo";
import { QueryClient, focusManager, onlineManager } from "@tanstack/react-query";
import { AppState, Platform, type AppStateStatus } from "react-native";

import { isApiError } from "@/lib/api/api-error";

/** Quanto tempo o cache fica no aparelho. `gcTime` precisa ser >= ao `maxAge` do persister. */
export const PERSIST_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: PERSIST_MAX_AGE,
      retry: (failureCount, error) => {
        // Erros 4xx não melhoram com nova tentativa.
        if (isApiError(error) && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      // Sem rede, o padrão ("online") pausa a mutação e a tela fica travada em "salvando" sem
      // explicar. Com "always" ela falha na hora e a tela mostra o erro de conexão.
      networkMode: "always",
    },
  },
});

/** Liga o React Query ao estado de rede e ao ciclo de vida do app (React Native). */
export function setupQueryManagers(): () => void {
  onlineManager.setEventListener(setOnline =>
    NetInfo.addEventListener(state => setOnline(!!state.isConnected))
  );

  const subscription = AppState.addEventListener("change", (status: AppStateStatus) => {
    if (Platform.OS !== "web") {
      focusManager.setFocused(status === "active");
    }
  });

  return () => subscription.remove();
}
