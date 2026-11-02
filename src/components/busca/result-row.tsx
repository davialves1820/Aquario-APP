import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { ResultItem } from "@/lib/busca/busca";

export type ResultRowProps = { item: ResultItem; onPress: () => void };

export function ResultRow({ item, onPress }: ResultRowProps) {
  const theme = useTheme();
  const externo = item.destino.kind === "web";

  return (
    <Pressable
      accessibilityRole={externo ? "link" : "button"}
      accessibilityLabel={item.subtitulo ? `${item.titulo}, ${item.subtitulo}` : item.titulo}
      accessibilityHint={externo ? "Abre no navegador" : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      {item.imagem !== undefined ? <Avatar uri={item.imagem} nome={item.titulo} size={36} /> : null}
      <View style={styles.text}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {item.titulo}
        </ThemedText>
        {item.subtitulo ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {item.subtitulo}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  text: { flex: 1, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
