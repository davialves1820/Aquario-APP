import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DIAS, TURNOS, celula } from "@/lib/planejamento/disponibilidade";

export type DisponibilidadeGridProps = {
  bloqueadas: ReadonlySet<string>;
  onAlternar: (chave: string) => void;
};

/** Grade dia × turno: tocar marca o turno como indisponível (as turmas nele ficam de fora). */
export function DisponibilidadeGrid({ bloqueadas, onAlternar }: DisponibilidadeGridProps) {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <View style={styles.label} />
        {DIAS.map(dia => (
          <ThemedText key={dia.day} type="smallBold" style={styles.header}>
            {dia.label}
          </ThemedText>
        ))}
      </View>
      {TURNOS.map(turno => (
        <View key={turno.id} style={styles.row}>
          <ThemedText type="small" style={styles.label}>
            {turno.label}
          </ThemedText>
          {DIAS.map(dia => {
            const chave = celula(dia.day, turno.id);
            const bloqueada = bloqueadas.has(chave);
            return (
              <Pressable
                key={chave}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: bloqueada }}
                accessibilityLabel={`${dia.label} à ${turno.label.toLowerCase()}: ${bloqueada ? "indisponível" : "disponível"}`}
                onPress={() => onAlternar(chave)}
                style={[
                  styles.cell,
                  {
                    borderColor: theme.border,
                    backgroundColor: bloqueada ? theme.danger : theme.backgroundElement,
                  },
                ]}
              >
                <ThemedText
                  type="small"
                  style={{ color: bloqueada ? "#FFFFFF" : theme.textSecondary }}
                >
                  {bloqueada ? "✕" : ""}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: Spacing.one },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.one },
  label: { width: 56 },
  header: { flex: 1, textAlign: "center" },
  cell: {
    flex: 1,
    minHeight: MinTouchTarget,
    borderWidth: 1,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
});
