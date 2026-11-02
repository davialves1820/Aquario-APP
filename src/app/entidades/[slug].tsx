import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { LinkList } from "@/components/entidades/link-list";
import { MembroRow } from "@/components/entidades/membro-row";
import { ProjetoCard } from "@/components/entidades/projeto-card";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useEntidade, useProjetosDaEntidade } from "@/hooks/use-entidades";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { TIPO_LABEL, getLinks, splitMembros } from "@/lib/entidades/entidades";

export default function EntidadeScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const entidade = useEntidade(slug);
  const projetos = useProjetosDaEntidade(entidade.data?.id);
  const membros = useMemo(() => splitMembros(entidade.data?.membros ?? []), [entidade.data]);

  if (!entidade.data) {
    const notFound = isApiError(entidade.error) && entidade.error.status === 404;
    return (
      <Screen edges={[]}>
        {entidade.isPending ? (
          <ThemedText themeColor="textSecondary">Carregando entidade...</ThemedText>
        ) : notFound ? (
          <ThemedText themeColor="textSecondary">Entidade não encontrada.</ThemedText>
        ) : (
          <>
            <FormMessage
              type="error"
              message={getErrorMessage(entidade.error, "Não foi possível carregar a entidade.")}
            />
            <Button title="Tentar novamente" onPress={() => void entidade.refetch()} />
          </>
        )}
      </Screen>
    );
  }

  const dados = entidade.data;
  const info = [dados.location, dados.centro?.sigla].filter(Boolean).join(" · ");

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: dados.nome }} />

      <View style={styles.hero}>
        <Avatar uri={dados.urlFoto} nome={dados.nome} size={72} />
        <View style={styles.heroText}>
          <ThemedText type="subtitle">{dados.nome}</ThemedText>
          <ThemedText type="small" themeColor="accent">
            {TIPO_LABEL[dados.tipo]}
          </ThemedText>
          {info ? (
            <ThemedText type="small" themeColor="textSecondary">
              {info}
            </ThemedText>
          ) : null}
        </View>
      </View>

      {dados.subtitle ? <ThemedText type="smallBold">{dados.subtitle}</ThemedText> : null}
      {dados.descricao ? <ThemedText>{dados.descricao}</ThemedText> : null}
      <LinkList links={getLinks(dados)} />

      <View style={styles.block}>
        <ThemedText type="smallBold" accessibilityRole="header">
          Projetos
        </ThemedText>
        {projetos.isPending ? (
          <ThemedText type="small" themeColor="textSecondary">
            Carregando projetos...
          </ThemedText>
        ) : projetos.isError ? (
          <FormMessage
            type="error"
            message={getErrorMessage(projetos.error, "Não foi possível carregar os projetos.")}
          />
        ) : projetos.data?.length ? (
          projetos.data.map(projeto => (
            <ProjetoCard
              key={projeto.id}
              projeto={projeto}
              onPress={() =>
                router.push({ pathname: "/projetos/[slug]", params: { slug: projeto.slug } })
              }
            />
          ))
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Nenhum projeto publicado.
          </ThemedText>
        )}
      </View>

      <View style={styles.block}>
        <ThemedText type="smallBold" accessibilityRole="header">
          Membros
        </ThemedText>
        {membros.atuais.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nenhum membro atual cadastrado.
          </ThemedText>
        ) : null}
        {membros.atuais.map(membro => (
          <MembroRow key={membro.id} membro={membro} />
        ))}
      </View>

      {membros.antigos.length ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Ex-membros
          </ThemedText>
          {membros.antigos.map(membro => (
            <MembroRow key={membro.id} membro={membro} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  heroText: { flex: 1, gap: Spacing.half },
  block: { gap: Spacing.two },
});
