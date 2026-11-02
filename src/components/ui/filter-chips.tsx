import { Pressable, ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type FilterChipsProps<T extends string> = {
  options: { value: T | null; label: string }[];
  selected: T | null;
  onSelect: (value: T | null) => void;
};

/** Chips de filtro de escolha única, com rolagem horizontal. */
export function FilterChips<T extends string>({
  options,
  selected,
  onSelect,
}: FilterChipsProps<T>) {
  const theme = useTheme();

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
    justifyContent: "center",
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
});
