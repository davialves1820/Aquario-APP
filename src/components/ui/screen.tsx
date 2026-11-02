import { ScrollView, StyleSheet, type ScrollViewProps } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type ScreenProps = ScrollViewProps & {
  /** Use `[]` em telas com cabeçalho nativo, que já respeita a área segura. */
  edges?: Edge[];
};

/** Contêiner padrão das telas: área segura, rolagem e espaçamento. */
export function Screen({ contentContainerStyle, edges = ["top"], ...rest }: ScreenProps) {
  const theme = useTheme();

  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        {...rest}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
});
