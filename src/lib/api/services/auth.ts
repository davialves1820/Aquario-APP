import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Usuario } from "@/types/usuario";

type TokenResponse = { token: string };
type MessageResponse = { message: string };

export type RegisterRequest = {
  nome: string;
  email: string;
  senha: string;
  centroId: string;
  cursoId: string;
};

export type RegisterResponse = {
  message: string;
  usuarioId: string;
  /** `true` quando o backend verifica automaticamente (ex.: ambiente de desenvolvimento). */
  verificado: boolean;
};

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

  register: (data: RegisterRequest): Promise<RegisterResponse> =>
    api.post<RegisterResponse>(ENDPOINTS.REGISTER, data, { auth: false }),

  forgotPassword: (email: string): Promise<MessageResponse> =>
    api.post<MessageResponse>(ENDPOINTS.FORGOT_PASSWORD, { email }, { auth: false }),

  resendVerification: (email: string): Promise<MessageResponse> =>
    api.post<MessageResponse>(ENDPOINTS.RESEND_VERIFICATION, { email }, { auth: false }),

  /** Exclui a conta de quem está autenticado. Irreversível. */
  deleteAccount: (): Promise<MessageResponse> => api.delete<MessageResponse>(ENDPOINTS.USUARIO_ME),
};
