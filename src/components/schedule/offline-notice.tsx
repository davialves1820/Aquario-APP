import { StyleSheet, View } from "react-native";

import { OfflineBanner } from "@/components/ui/offline-banner";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type OfflineNoticeProps = {
  /** `true` quando os dados exibidos vêm do cache. */
  isOffline: boolean;
  lastUpdated: Date | null;
};

function formatUpdatedAt(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day}/${month} às ${hours}:${minutes}`;
}

/**
 * Aviso de dados em cache e hora da última atualização. Sem dados salvos, avisa apenas se o
 * aparelho estiver sem internet.
 */
export function OfflineNotice({ isOffline, lastUpdated }: OfflineNoticeProps) {
  const theme = useTheme();
  if (!isOffline && !lastUpdated) {
    return <OfflineBanner />;
  }
  const updated = lastUpdated ? `Atualizado em ${formatUpdatedAt(lastUpdated)}.` : "";

  if (!isOffline) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {updated}
      </ThemedText>
    );
  }
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.box, { borderColor: theme.accent, backgroundColor: theme.backgroundElement }]}
    >
      <ThemedText type="smallBold">Sem conexão: mostrando dados salvos.</ThemedText>
      {updated ? (
        <ThemedText type="small" themeColor="textSecondary">
          {updated}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.one },
});
