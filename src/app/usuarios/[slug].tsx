import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { VinculoRow } from "@/components/perfil/vinculo-row";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { usePerfilPublico } from "@/hooks/use-perfil";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { separarVinculos } from "@/lib/perfil/vinculos";

/** Perfil público de um estudante: foto, curso e vínculos com entidades. */
export default function UsuarioScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const { usuario, vinculos } = usePerfilPublico(slug);
  const { atuais, anteriores } = useMemo(
    () => separarVinculos(vinculos.data ?? []),
    [vinculos.data]
  );

  if (!usuario.data) {
    const naoEncontrado = isApiError(usuario.error) && usuario.error.status === 404;
    return (
      <Screen edges={[]}>
        {usuario.isPending ? (
          <ThemedText themeColor="textSecondary">Carregando perfil...</ThemedText>
        ) : naoEncontrado ? (
          <ThemedText themeColor="textSecondary">Perfil não encontrado.</ThemedText>
        ) : (
          <>
            <FormMessage
              type="error"
              message={getErrorMessage(usuario.error, "Não foi possível carregar o perfil.")}
            />
            <Button title="Tentar novamente" onPress={() => void usuario.refetch()} />
          </>
        )}
      </Screen>
    );
  }

  const pessoa = usuario.data;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: pessoa.nome }} />
      <View style={styles.header}>
        <Avatar uri={pessoa.urlFotoPerfil} nome={pessoa.nome} size={96} shape="circle" />
        <ThemedText type="subtitle" style={styles.center}>
          {pessoa.nome}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.center}>
          {pessoa.curso.nome} · {pessoa.centro.sigla}
        </ThemedText>
      </View>

      {vinculos.isPending ? (
        <ThemedText themeColor="textSecondary">Carregando entidades...</ThemedText>
      ) : null}
      {vinculos.isError ? (
        <FormMessage
          type="error"
          message={getErrorMessage(vinculos.error, "Não foi possível carregar as entidades.")}
        />
      ) : null}
      {atuais.length > 0 ? (
        <>
          <ThemedText type="subtitle">Entidades</ThemedText>
          {atuais.map(vinculo => (
            <VinculoRow key={vinculo.id} vinculo={vinculo} />
          ))}
        </>
      ) : null}
      {anteriores.length > 0 ? (
        <>
          <ThemedText type="subtitle">Participações anteriores</ThemedText>
          {anteriores.map(vinculo => (
            <VinculoRow key={vinculo.id} vinculo={vinculo} />
          ))}
        </>
      ) : null}
      {vinculos.isSuccess && atuais.length === 0 && anteriores.length === 0 ? (
        <ThemedText themeColor="textSecondary">Sem vínculos com entidades.</ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: Spacing.one },
  center: { textAlign: "center" },
});
