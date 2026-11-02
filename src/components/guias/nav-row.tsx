import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type NavRowProps = {
  title: string;
  subtitle?: string;
  /** Recuo para subseções. */
  nested?: boolean;
  onPress: () => void;
};

/** Linha navegável dos guias (guia, seção ou subseção). */
export function NavRow({ title, subtitle, nested = false, onPress }: NavRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        nested && styles.nested,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.text}>
        <ThemedText type={nested ? "small" : "smallBold"}>{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  nested: { marginLeft: Spacing.four },
  text: { flex: 1, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
