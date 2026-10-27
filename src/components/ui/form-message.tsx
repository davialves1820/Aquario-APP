import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type FormMessageProps = {
  type: "error" | "success";
  message?: string;
};

/** Mensagem de retorno de formulário, anunciada pelo leitor de tela. */
export function FormMessage({ type, message }: FormMessageProps) {
  const theme = useTheme();
  if (!message) {
    return null;
  }
  const color = type === "error" ? theme.danger : theme.accent;

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole={type === "error" ? "alert" : "text"}
      style={[styles.box, { borderColor: color, backgroundColor: theme.backgroundElement }]}
    >
      <ThemedText style={{ color }}>{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three },
});
