import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { TIPO_VAGA_LABEL, prazoLabel } from "@/lib/vagas/vagas";
import type { Vaga } from "@/types/vaga";

export type VagaCardProps = { vaga: Vaga; onPress: () => void };

/** Memoizado: é o item da lista virtualizada de vagas. */
export const VagaCard = memo(function VagaCard({ vaga, onPress }: VagaCardProps) {
  const theme = useTheme();
  const tipo = TIPO_VAGA_LABEL[vaga.tipoVaga];
  const prazo = prazoLabel(vaga.dataFinalizacao);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${vaga.titulo}, ${tipo}, ${vaga.entidade.nome}. ${prazo}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}
    >
      <Avatar uri={vaga.entidade.urlFoto} nome={vaga.entidade.nome} size={44} />
      <View style={styles.text}>
        <ThemedText type="smallBold">{vaga.titulo}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {vaga.entidade.nome} · {tipo}
        </ThemedText>
        <ThemedText type="small" themeColor="accent">
          {prazo}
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
