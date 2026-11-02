import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { resolveMediaUrl } from "@/lib/media";

export type AvatarProps = {
  uri: string | null | undefined;
  nome: string;
  size?: number;
  /** Logos de entidade são quadrados; fotos de pessoas, redondas. */
  shape?: "square" | "circle";
};

function iniciais(nome: string): string {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(parte => parte[0]?.toUpperCase())
    .join("");
}

/** Imagem com cache em disco (`expo-image`) e iniciais quando não há imagem ou ela falha. */
export function Avatar({ uri, nome, size = 48, shape = "square" }: AvatarProps) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const source = resolveMediaUrl(uri);
  const box = {
    width: size,
    height: size,
    borderRadius: shape === "circle" ? size / 2 : Radius.md,
    backgroundColor: theme.backgroundElement,
  };

  if (!source || failed) {
    return (
      <View style={[styles.fallback, box]} accessibilityElementsHidden>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {iniciais(nome)}
        </ThemedText>
      </View>
    );
  }
  return (
    <Image
      source={source}
      style={box}
      contentFit={shape === "circle" ? "cover" : "contain"}
      cachePolicy="memory-disk"
      transition={150}
      accessibilityIgnoresInvertColors
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: "center", justifyContent: "center" },
});
