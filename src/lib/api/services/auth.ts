import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Usuario } from "@/types/usuario";

type TokenResponse = { token: string };

export const authService = {
  login: async (email: string, senha: string): Promise<string> => {
    const { token } = await api.post<TokenResponse>(
      ENDPOINTS.LOGIN,
      { email, senha },
      { auth: false }
    );
    return token;
  },

  refresh: async (): Promise<string> => {
    const { token } = await api.post<TokenResponse>(ENDPOINTS.REFRESH);
    return token;
  },

  me: (): Promise<Usuario> => api.get<Usuario>(ENDPOINTS.ME),
};
