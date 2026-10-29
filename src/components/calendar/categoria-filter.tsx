import { Pressable, ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { CATEGORIA_LABEL } from "@/lib/calendar/eventos";
import type { CategoriaEvento } from "@/types/calendario-academico";

export type CategoriaFilterProps = {
  categorias: CategoriaEvento[];
  /** `null` = todas. */
  selected: CategoriaEvento | null;
  onSelect: (categoria: CategoriaEvento | null) => void;
};

/** Chips de filtro por categoria, com rolagem horizontal. */
export function CategoriaFilter({ categorias, selected, onSelect }: CategoriaFilterProps) {
  const theme = useTheme();
  const options: { value: CategoriaEvento | null; label: string }[] = [
    { value: null, label: "Todas" },
    ...categorias.map(value => ({ value, label: CATEGORIA_LABEL[value] })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map(({ value, label }) => {
        const active = value === selected;
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`Filtrar por ${label}`}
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
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
