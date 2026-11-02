import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { PushDispositivo, PushPreferencias } from "@/types/push";

export const pushService = {
  get: (token: string): Promise<PushDispositivo> =>
    api.get<PushDispositivo>(ENDPOINTS.PUSH_DISPOSITIVOS(token)),

  register: (input: {
    token: string;
    plataforma: "android" | "ios";
    preferencias: PushPreferencias;
  }): Promise<PushDispositivo> => api.put<PushDispositivo>(ENDPOINTS.PUSH_DISPOSITIVOS(), input),

  remove: (token: string): Promise<void> => api.delete<void>(ENDPOINTS.PUSH_DISPOSITIVOS(token)),
};
