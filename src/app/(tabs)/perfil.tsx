import { Link, router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { PRIVACY_POLICY_URL } from "@/constants/app";
import { Spacing } from "@/constants/theme";
import { useFotoPerfil } from "@/hooks/use-perfil";
import { getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import { FotoInvalidaError, escolherFoto } from "@/lib/perfil/foto";

export default function PerfilScreen() {
  const { usuario, signOut } = useAuth();
  const { trocar, remover, isSaving } = useFotoPerfil();
  const [erroFoto, setErroFoto] = useState<string>();

  async function trocarFoto() {
    setErroFoto(undefined);
    try {
      const foto = await escolherFoto();
      if (foto) {
        await trocar.mutateAsync(foto);
      }
    } catch (err) {
      setErroFoto(
        err instanceof FotoInvalidaError
          ? err.message
          : getErrorMessage(err, "Não foi possível trocar a foto.")
      );
    }
  }

  function removerFoto() {
    Alert.alert("Remover foto?", "Seu perfil volta a mostrar as iniciais do seu nome.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => {
          setErroFoto(undefined);
          remover
            .mutateAsync()
            .catch(err => setErroFoto(getErrorMessage(err, "Não foi possível remover a foto.")));
        },
      },
    ]);
  }

  return (
    <Screen>
      <ThemedText type="title">Perfil</ThemedText>
      {usuario ? (
        <View style={styles.header}>
          <Avatar uri={usuario.urlFotoPerfil} nome={usuario.nome} size={96} shape="circle" />
          <View style={styles.info}>
            <ThemedText type="subtitle">{usuario.nome}</ThemedText>
            <ThemedText themeColor="textSecondary">{usuario.email}</ThemedText>
            <ThemedText themeColor="textSecondary">
              {usuario.curso.nome} · {usuario.centro.sigla}
            </ThemedText>
          </View>
          <View style={styles.row}>
            <Button
              title={usuario.urlFotoPerfil ? "Trocar foto" : "Adicionar foto"}
              variant="secondary"
              loading={trocar.isPending}
              disabled={isSaving}
              onPress={() => void trocarFoto()}
              style={styles.flex}
            />
            {usuario.urlFotoPerfil ? (
              <Button
                title="Remover foto"
                variant="ghost"
                disabled={isSaving}
                onPress={removerFoto}
                style={styles.flex}
              />
            ) : null}
          </View>
          <FormMessage type="error" message={erroFoto} />
        </View>
      ) : null}
      <Link href="/editar-perfil" asChild>
        <Button title="Editar perfil" variant="secondary" />
      </Link>
      <Link href="/vinculos" asChild>
        <Button title="Minhas entidades" variant="secondary" />
      </Link>
      {usuario?.slug ? (
        <Button
          title="Ver meu perfil público"
          variant="ghost"
          onPress={() =>
            router.push({ pathname: "/usuarios/[slug]", params: { slug: usuario.slug as string } })
          }
        />
      ) : null}
      <Link href="/academico" asChild>
        <Button title="Dados acadêmicos (SIGAA)" variant="secondary" />
      </Link>
      <Link href="/notificacoes" asChild>
        <Button title="Notificações" variant="secondary" />
      </Link>
      <Link href="/sobre" asChild>
        <Button title="Sobre o Aquário" variant="ghost" />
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
  header: { gap: Spacing.two },
  info: { gap: Spacing.one },
  row: { flexDirection: "row", gap: Spacing.two },
  flex: { flex: 1 },
  danger: { marginTop: Spacing.four },
});
