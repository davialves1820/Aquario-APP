import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { configureApiClient } from "@/lib/api/api-client";
import { isApiError } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { shouldRefreshToken } from "@/lib/auth/jwt";
import { tokenStorage } from "@/lib/auth/token-storage";
import { saveRecentes } from "@/lib/busca/recentes";
import { desregistrarAparelho, salvarToken } from "@/lib/notifications/push";
import { persister } from "@/lib/query/persister";
import { queryClient } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";
import type { Usuario } from "@/types/usuario";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthContextValue = {
  status: AuthStatus;
  usuario: Usuario | null;
  signIn: (email: string, senha: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Exclui a conta no servidor e encerra a sessão. */
  deleteAccount: () => Promise<void>;
  /** Substitui os dados do usuário em memória e no cache (ex.: depois de trocar a foto). */
  atualizarUsuario: (usuario: Usuario) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const tokenRef = useRef<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const saveToken = useCallback(async (token: string) => {
    tokenRef.current = token;
    await tokenStorage.set(token);
  }, []);

  const clearSession = useCallback(async () => {
    tokenRef.current = null;
    setUsuario(null);
    setStatus("unauthenticated");
    queryClient.clear();
    // O cache em disco tem dados pessoais (horário): apaga junto com a sessão.
    void persister.removeClient();
    void saveRecentes([]);
    await tokenStorage.clear();
  }, []);

  /** Renova o JWT quando está perto de expirar; falhas de rede são ignoradas. */
  const refreshIfNeeded = useCallback(async () => {
    const token = tokenRef.current;
    if (!token || !shouldRefreshToken(token)) {
      return;
    }
    try {
      await saveToken(await authService.refresh());
    } catch (_error) {
      // 401 já encerra a sessão via onUnauthorized; sem rede, tenta na próxima vez.
    }
  }, [saveToken]);

  useEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: () => void clearSession(),
    });
  }, [clearSession]);

  // Restaura a sessão persistida ao abrir o app.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const stored = await tokenStorage.get();
      if (!stored) {
        if (!cancelled) {
          setStatus("unauthenticated");
        }
        return;
      }

      tokenRef.current = stored;
      try {
        const me = await authService.me();
        if (!cancelled) {
          queryClient.setQueryData(queryKeys.perfil, me);
          setUsuario(me);
          setStatus("authenticated");
          void refreshIfNeeded();
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (isApiError(error) && error.isUnauthorized) {
          await clearSession();
        } else {
          // Sem rede: mantém a sessão para permitir uso offline dos dados em cache.
          setStatus("authenticated");
        }
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [clearSession, refreshIfNeeded]);

  // Ao voltar para o app, renova o token se necessário.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") {
        void refreshIfNeeded();
      }
    });
    return () => subscription.remove();
  }, [refreshIfNeeded]);

  const signIn = useCallback(
    async (email: string, senha: string) => {
      await saveToken(await authService.login(email, senha));
      const me = await authService.me();
      queryClient.setQueryData(queryKeys.perfil, me);
      setUsuario(me);
      setStatus("authenticated");
    },
    [saveToken]
  );

  const deleteAccount = useCallback(async () => {
    if (!usuario) {
      throw new Error("Nenhum usuário autenticado para excluir.");
    }
    await authService.deleteAccount();
    // O backend apaga os aparelhos junto com a conta; só esquece o token local.
    await salvarToken(null);
    await clearSession();
  }, [usuario, clearSession]);

  /** Sair: o aparelho deixa de receber notificações da conta antes da sessão acabar. */
  const signOut = useCallback(async () => {
    await desregistrarAparelho();
    await clearSession();
  }, [clearSession]);

  const atualizarUsuario = useCallback((novo: Usuario) => {
    queryClient.setQueryData(queryKeys.perfil, novo);
    setUsuario(novo);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, usuario, signIn, signOut, deleteAccount, atualizarUsuario }),
    [status, usuario, signIn, signOut, deleteAccount, atualizarUsuario]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  }
  return context;
}
