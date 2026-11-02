import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { TIPO_LABEL } from "@/lib/entidades/entidades";
import type { Entidade } from "@/types/entidade";

export type EntidadeCardProps = {
  entidade: Pick<Entidade, "nome" | "subtitle" | "tipo" | "urlFoto">;
  onPress: () => void;
};

/** Memoizado: é o item da lista virtualizada de entidades. */
export const EntidadeCard = memo(function EntidadeCard({ entidade, onPress }: EntidadeCardProps) {
  const theme = useTheme();
  const tipo = TIPO_LABEL[entidade.tipo];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entidade.nome}, ${tipo}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      <Avatar uri={entidade.urlFoto} nome={entidade.nome} />
      <View style={styles.text}>
        <ThemedText type="smallBold">{entidade.nome}</ThemedText>
        {entidade.subtitle ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {entidade.subtitle}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="accent">
          {tipo}
        </ThemedText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  text: { flex: 1, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
