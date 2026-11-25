import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Spacing } from "@/constants/theme";
import { periodoVinculo, rotuloVinculo } from "@/lib/perfil/vinculos";
import type { Vinculo } from "@/types/usuario";

export type VinculoRowProps = {
  vinculo: Vinculo;
  /** Ações de edição (só no próprio perfil). */
  onEncerrar?: (vinculo: Vinculo) => void;
  onRemover?: (vinculo: Vinculo) => void;
  disabled?: boolean;
};

/** Vínculo com entidade: abre a entidade e, no próprio perfil, permite encerrar ou remover. */
export function VinculoRow({ vinculo, onEncerrar, onRemover, disabled }: VinculoRowProps) {
  const detalhe = `${rotuloVinculo(vinculo)} · ${periodoVinculo(vinculo)}`;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${vinculo.entidade.nome}, ${detalhe}`}
        onPress={() =>
          router.push({ pathname: "/entidades/[slug]", params: { slug: vinculo.entidade.slug } })
        }
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Avatar uri={vinculo.entidade.urlFoto} nome={vinculo.entidade.nome} size={40} />
        <View style={styles.text}>
          <ThemedText type="smallBold">{vinculo.entidade.nome}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {detalhe}
          </ThemedText>
        </View>
      </Pressable>
      {onEncerrar || onRemover ? (
        <View style={styles.actions}>
          {onEncerrar ? (
            <Button
              title="Encerrar"
              variant="ghost"
              disabled={disabled}
              accessibilityLabel={`Encerrar vínculo com ${vinculo.entidade.nome}`}
              onPress={() => onEncerrar(vinculo)}
            />
          ) : null}
          {onRemover ? (
            <Button
              title="Remover"
              variant="ghost"
              disabled={disabled}
              accessibilityLabel={`Remover vínculo com ${vinculo.entidade.nome}`}
              onPress={() => onRemover(vinculo)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  row: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  text: { flex: 1 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.two },
  pressed: { opacity: 0.7 },
});
