import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useIsOnline } from "@/hooks/use-is-online";
import { useTheme } from "@/hooks/use-theme";

/**
 * Aviso de que o aparelho está sem internet; não mostra nada quando há conexão. Sem ele, uma tela
 * sem dados salvos fica em "Carregando..." sem dizer o motivo.
 */
export function OfflineBanner() {
  const theme = useTheme();
  const isOnline = useIsOnline();
  if (isOnline) {
    return null;
  }
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.box, { borderColor: theme.accent, backgroundColor: theme.backgroundElement }]}
    >
      <ThemedText type="smallBold">Você está sem internet.</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        O que não está salvo no aparelho só carrega quando a conexão voltar.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.one },
});
