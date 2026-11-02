import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

import { resolveLink } from "@/lib/links";

/** Abre um link de conteúdo: rota do app, navegador do sistema (`expo-web-browser`) ou e-mail. */
export function openLink(url: string): void {
  const link = resolveLink(url);
  if (link.kind === "internal") {
    router.push(link.href);
  } else if (link.kind === "external") {
    void WebBrowser.openBrowserAsync(link.url);
  } else if (link.kind === "mailto") {
    void Linking.openURL(link.url);
  }
}
