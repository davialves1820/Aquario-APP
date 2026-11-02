import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { EstadoDisciplina } from "@/lib/curriculo/status";

/** O estado é sempre escrito, para não depender só de cor. */
export const ESTADO_LABEL: Record<EstadoDisciplina, string> = {
  concluida: "Concluída",
  cursando: "Cursando",
  disponivel: "Disponível",
  bloqueada: "Bloqueada",
};

export function StatusBadge({ estado }: { estado: EstadoDisciplina }) {
  const theme = useTheme();
  const style = {
    concluida: { backgroundColor: theme.primary, borderColor: theme.primary },
    cursando: { backgroundColor: theme.backgroundElement, borderColor: theme.accent },
    disponivel: { backgroundColor: theme.background, borderColor: theme.accent },
    bloqueada: { backgroundColor: theme.background, borderColor: theme.border },
  }[estado];
  const color = {
    concluida: theme.primaryForeground,
    cursando: theme.accent,
    disponivel: theme.accent,
    bloqueada: theme.textSecondary,
  }[estado];

  return (
    <View style={[styles.badge, style]}>
      <ThemedText type="smallBold" style={{ color }}>
        {ESTADO_LABEL[estado]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    alignSelf: "flex-start",
  },
});
