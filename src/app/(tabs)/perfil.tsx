import { Link } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { PRIVACY_POLICY_URL } from "@/constants/app";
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
      <Link href="/academico" asChild>
        <Button title="Dados acadêmicos (SIGAA)" variant="secondary" />
      </Link>
      <Link href="/notificacoes" asChild>
        <Button title="Notificações" variant="secondary" />
      </Link>
      <Button
        title="Política de privacidade"
        variant="ghost"
        onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
      />
      <Button title="Sair" variant="secondary" onPress={() => void signOut()} />
      <View style={styles.danger}>
        <Link href="/excluir-conta" asChild>
          <Button title="Excluir conta" variant="ghost" />
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { gap: Spacing.one },
  danger: { marginTop: Spacing.four },
});
