import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Spacing } from "@/constants/theme";
import type { Membro } from "@/types/entidade";

/** Membro da entidade; com slug, abre o perfil público da pessoa. */
export function MembroRow({ membro }: { membro: Membro }) {
  const detalhe = [membro.cargo?.nome, membro.usuario.curso?.nome].filter(Boolean).join(" · ");
  const label = detalhe ? `${membro.usuario.nome}, ${detalhe}` : membro.usuario.nome;
  const slug = membro.usuario.slug;

  const conteudo = (
    <>
      <Avatar
        uri={membro.usuario.urlFotoPerfil}
        nome={membro.usuario.nome}
        size={40}
        shape="circle"
      />
      <View style={styles.text}>
        <ThemedText type="smallBold">{membro.usuario.nome}</ThemedText>
        {detalhe ? (
          <ThemedText type="small" themeColor="textSecondary">
            {detalhe}
          </ThemedText>
        ) : null}
      </View>
    </>
  );

  if (!slug) {
    return (
      <View style={styles.row} accessible accessibilityLabel={label}>
        {conteudo}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint="Abre o perfil"
      onPress={() => router.push({ pathname: "/usuarios/[slug]", params: { slug } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {conteudo}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  text: { flex: 1 },
  pressed: { opacity: 0.7 },
});
