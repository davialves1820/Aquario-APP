import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

/**
 * Pede permissão para enviar notificações (opcional no onboarding).
 * Retorna `true` se concedida. No Android 13+ o prompt só aparece depois de existir um canal.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Avisos do Aquário",
        importance: AndroidImportance.DEFAULT,
      });
    }
    const result = await Notifications.requestPermissionsAsync();
    return result.granted;
  } catch (_error) {
    // A permissão é opcional: qualquer falha apenas segue o onboarding sem notificações.
    return false;
  }
}
