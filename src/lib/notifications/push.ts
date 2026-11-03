import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { pushService } from "@/lib/api/services/push";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import type { PushPreferencias } from "@/types/push";

/** Token Expo registrado neste aparelho, para removê-lo no logout. */
export const PUSH_TOKEN_KEY = "aquario.push.token.v1";

export const SEM_NOTIFICACOES: PushPreferencias = { prazos: false, vagas: false, entidades: false };

/** `projectId` do EAS: sem ele o Expo não emite token de push (ex.: builds sem EAS). */
export function getProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return Constants.easConfig?.projectId ?? extra?.eas?.projectId ?? null;
}

export function pushDisponivel(): boolean {
  return Platform.OS !== "web" && getProjectId() !== null;
}

export type ResultadoToken =
  { ok: true; token: string } | { ok: false; motivo: "sem-permissao" | "indisponivel" };

/** Pede a permissão (só agora, quando o usuário liga uma categoria) e obtém o token Expo. */
export async function obterTokenPush(): Promise<ResultadoToken> {
  const projectId = getProjectId();
  if (Platform.OS === "web" || !projectId) {
    return { ok: false, motivo: "indisponivel" };
  }
  if (!(await requestNotificationPermission())) {
    return { ok: false, motivo: "sem-permissao" };
  }
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { ok: true, token: data };
  } catch {
    // Emulador sem Google Play Services, FCM não configurado, sem rede no registro etc.
    return { ok: false, motivo: "indisponivel" };
  }
}

export async function getTokenSalvo(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function salvarToken(token: string | null): Promise<void> {
  if (token) {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
  }
}

export const plataformaAtual = (): "android" | "ios" => (Platform.OS === "ios" ? "ios" : "android");

/**
 * Remove o aparelho da conta (logout). Melhor esforço: sem rede, o backend apaga o token quando o
 * Expo avisar que ele não é mais válido.
 */
export async function desregistrarAparelho(): Promise<void> {
  const token = await getTokenSalvo();
  if (!token) {
    return;
  }
  try {
    await pushService.remove(token);
  } catch {
    // Segue com o logout mesmo assim.
  }
  await salvarToken(null);
}
