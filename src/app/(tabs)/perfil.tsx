import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth/auth-provider";

export default function PerfilScreen() {
  const { usuario, signOut } = useAuth();

  return (
    <Screen>
      <ThemedText type="title">Perfil</ThemedText>
      {usuario ? (
        <View style={styles.info}>
          <ThemedText type="subtitle">{usuario.nome}</ThemedText>
          <ThemedText themeColor="textSecondary">{usuario.email}</ThemedText>
          <ThemedText themeColor="textSecondary">
            {usuario.curso.nome} · {usuario.centro.sigla}
          </ThemedText>
        </View>
      ) : null}
      <Button title="Sair" variant="secondary" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { gap: Spacing.one },
});
