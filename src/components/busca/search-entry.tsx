import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/** Atalho com cara de campo de busca que abre a busca global (Início e Explorar). */
export function SearchEntry() {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel="Buscar no Aquário"
      accessibilityHint="Abre a busca por entidades, projetos, vagas, disciplinas, guias e salas"
      onPress={() => router.push("/busca")}
      style={({ pressed }) => [
        styles.entry,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      <MaterialIcons name="search" size={22} color={theme.textSecondary} />
      <ThemedText themeColor="textSecondary">Buscar no Aquário</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  entry: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  pressed: { opacity: 0.7 },
});
