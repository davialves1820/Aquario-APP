import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { configureApiClient } from "@/lib/api/api-client";
import { isApiError } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { tokenStorage } from "@/lib/auth/token-storage";
import { queryClient } from "@/lib/query/query-client";
import type { Usuario } from "@/types/usuario";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthContextValue = {
  status: AuthStatus;
  usuario: Usuario | null;
  signIn: (email: string, senha: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const tokenRef = useRef<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const clearSession = useCallback(async () => {
    tokenRef.current = null;
    setUsuario(null);
    setStatus("unauthenticated");
    queryClient.clear();
    await tokenStorage.clear();
  }, []);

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
          setUsuario(me);
          setStatus("authenticated");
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
  }, [clearSession]);

  const signIn = useCallback(async (email: string, senha: string) => {
    const token = await authService.login(email, senha);
    tokenRef.current = token;
    await tokenStorage.set(token);
    const me = await authService.me();
    setUsuario(me);
    setStatus("authenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, usuario, signIn, signOut: clearSession }),
    [status, usuario, signIn, clearSession]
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
