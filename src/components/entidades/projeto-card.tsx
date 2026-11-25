import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { resolveMediaUrl } from "@/lib/media";
import type { Projeto } from "@/types/projeto";

export type ProjetoCardProps = {
  projeto: Pick<Projeto, "titulo" | "subtitulo" | "urlImagem" | "tags">;
  /** Quem assina o projeto (no catálogo; dentro da entidade fica implícito). */
  autor?: string | null;
  onPress: () => void;
};

export function ProjetoCard({ projeto, autor, onPress }: ProjetoCardProps) {
  const theme = useTheme();
  const capa = resolveMediaUrl(projeto.urlImagem);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={autor ? `${projeto.titulo}, por ${autor}` : projeto.titulo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      {capa ? (
        <Image
          source={capa}
          style={styles.capa}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <View style={styles.text}>
        <ThemedText type="smallBold">{projeto.titulo}</ThemedText>
        {autor ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            por {autor}
          </ThemedText>
        ) : null}
        {projeto.subtitulo ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
            {projeto.subtitulo}
          </ThemedText>
        ) : null}
        {projeto.tags.length ? (
          <ThemedText type="small" themeColor="accent" numberOfLines={1}>
            {projeto.tags.map(tag => `#${tag}`).join("  ")}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: MinTouchTarget, borderWidth: 1, borderRadius: Radius.md, overflow: "hidden" },
  capa: { width: "100%", aspectRatio: 16 / 9 },
  text: { padding: Spacing.three, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
