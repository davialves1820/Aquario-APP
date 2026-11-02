import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type ProgressoCursoProps = { concluidas: number; total: number; percentual: number };

export function ProgressoCurso({ concluidas, total, percentual }: ProgressoCursoProps) {
  const theme = useTheme();
  const label = `${percentual}% concluído · ${concluidas} de ${total} obrigatórias`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Progresso do curso"
      accessibilityValue={{ min: 0, max: 100, now: percentual, text: label }}
      style={styles.container}
    >
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.fill, { width: `${percentual}%`, backgroundColor: theme.primary }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  track: { height: 8, borderRadius: Radius.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: Radius.full },
});
