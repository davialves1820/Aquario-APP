import { Pressable, ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { EstadoDisciplina } from "@/lib/curriculo/status";

export type FiltroStatus = "todas" | EstadoDisciplina;

const OPTIONS: { value: FiltroStatus; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "disponivel", label: "Disponíveis" },
  { value: "bloqueada", label: "Bloqueadas" },
  { value: "cursando", label: "Cursando" },
  { value: "concluida", label: "Concluídas" },
];

export type StatusFilterProps = {
  selected: FiltroStatus;
  onSelect: (value: FiltroStatus) => void;
};

export function StatusFilter({ selected, onSelect }: StatusFilterProps) {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {OPTIONS.map(({ value, label }) => {
        const active = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`Mostrar ${label.toLowerCase()}`}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(value)}
            style={[
              styles.chip,
              { borderColor: theme.primary },
              active && { backgroundColor: theme.primary },
            ]}
          >
            <ThemedText
              type="smallBold"
              style={{ color: active ? theme.primaryForeground : theme.primary }}
            >
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.two },
  chip: {
    minHeight: MinTouchTarget,
    justifyContent: "center",
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
});
