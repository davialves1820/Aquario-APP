import { Pressable, StyleSheet, View } from "react-native";

import { ESTADO_LABEL, StatusBadge } from "@/components/curriculo/status-badge";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { EstadoDisciplina } from "@/lib/curriculo/status";
import type { GradeDisciplina } from "@/types/curriculo";

export type DisciplinaRowProps = {
  disciplina: GradeDisciplina;
  estado: EstadoDisciplina;
  onPress: () => void;
};

export function DisciplinaRow({ disciplina, estado, onPress }: DisciplinaRowProps) {
  const theme = useTheme();
  const carga = disciplina.cargaHorariaTotal ? ` · ${disciplina.cargaHorariaTotal}h` : "";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${disciplina.nome}, ${disciplina.codigo}, ${ESTADO_LABEL[estado]}`}
      accessibilityHint="Abre pré-requisitos e detalhes"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.text}>
        <ThemedText type="smallBold">{disciplina.nome}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {disciplina.codigo}
          {carga}
          {disciplina.natureza === "OPTATIVA" ? " · Optativa" : ""}
        </ThemedText>
      </View>
      <StatusBadge estado={estado} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  text: { flex: 1, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
