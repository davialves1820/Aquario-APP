import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { resolveLink } from "@/lib/links";

/** Rota do app enviada no `data.url` da notificação; outras URLs são ignoradas. */
export function hrefDaNotificacao(response: Notifications.NotificationResponse | null | undefined) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== "string") {
    return null;
  }
  const link = resolveLink(url);
  return link.kind === "internal" ? link.href : null;
}

/**
 * Ao tocar numa notificação (inclusive com o app fechado), abre a tela correspondente.
 * Só depois do login: as telas ficam atrás do guard de sessão.
 */
export function useNotificationLinks(enabled: boolean) {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const href = enabled ? hrefDaNotificacao(response) : null;
    if (href) {
      router.push(href);
      void Notifications.clearLastNotificationResponseAsync();
    }
  }, [enabled, response]);
}
