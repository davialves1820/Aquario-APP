import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import type { Membro } from "@/types/entidade";

export function MembroRow({ membro }: { membro: Membro }) {
  const detalhe = [membro.cargo?.nome, membro.usuario.curso?.nome].filter(Boolean).join(" · ");

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={detalhe ? `${membro.usuario.nome}, ${detalhe}` : membro.usuario.nome}
    >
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
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  text: { flex: 1 },
});
