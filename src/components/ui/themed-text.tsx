import { StyleSheet, Text, type TextProps } from "react-native";

import type { ThemeColor } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type ThemedTextProps = TextProps & {
  type?: "default" | "title" | "subtitle" | "small" | "smallBold" | "link";
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = "default", themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const color = type === "link" && !themeColor ? theme.accent : theme[themeColor ?? "text"];

  return (
    <Text
      accessibilityRole={type === "title" || type === "subtitle" ? "header" : undefined}
      style={[{ color }, styles[type], style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: { fontSize: 16, lineHeight: 24 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: "700" },
  subtitle: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
  small: { fontSize: 14, lineHeight: 20 },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: "700" },
  link: { fontSize: 16, lineHeight: 24, textDecorationLine: "underline" },
});
