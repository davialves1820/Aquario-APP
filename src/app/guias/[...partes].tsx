import { router, Stack, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { NavRow } from "@/components/guias/nav-row";
import { Button } from "@/components/ui/button";
import { MarkdownText } from "@/components/ui/markdown-text";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { findGuia, findPagina, vizinhas, type Pagina } from "@/lib/guias/guias";
import type { Guia } from "@/types/guia";

/** `useLocalSearchParams` entrega rotas catch-all como lista, mas links antigos podem vir como texto. */
function toPartes(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) {
    return value;
  }
  return value ? value.split("/").filter(Boolean) : [];
}

const ir = (partes: string[]) =>
  router.push({ pathname: "/guias/[...partes]", params: { partes } });

function IndiceDoGuia({ guia }: { guia: Guia }) {
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: guia.titulo }} />
      <ThemedText type="subtitle">{guia.titulo}</ThemedText>
      <View style={styles.block}>
        {guia.secoes.map(secao => (
          <View key={secao.slug} style={styles.block}>
            <NavRow title={secao.titulo} onPress={() => ir([guia.slug, secao.slug])} />
            {secao.subsecoes.map(sub => (
              <NavRow
                key={sub.slug}
                title={sub.titulo}
                nested
                onPress={() => ir([guia.slug, secao.slug, sub.slug])}
              />
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

function Leitura({ pagina }: { pagina: Pagina }) {
  const { anterior, proxima } = vizinhas(pagina);
  const subsecoes = pagina.subsecao ? [] : pagina.secao.subsecoes;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: pagina.guia.titulo }} />
      <View style={styles.header}>
        <ThemedText type="small" themeColor="textSecondary">
          {pagina.subsecao ? `${pagina.guia.titulo} · ${pagina.secao.titulo}` : pagina.guia.titulo}
        </ThemedText>
        <ThemedText type="title">{pagina.titulo}</ThemedText>
      </View>

      {pagina.conteudo ? <MarkdownText text={pagina.conteudo} /> : null}

      {subsecoes.length ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Nesta seção
          </ThemedText>
          {subsecoes.map(sub => (
            <NavRow
              key={sub.slug}
              title={sub.titulo}
              onPress={() => ir([pagina.guia.slug, pagina.secao.slug, sub.slug])}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.pager}>
        {anterior ? (
          <Button
            title={`Anterior: ${anterior.titulo}`}
            variant="secondary"
            onPress={() =>
              router.replace({
                pathname: "/guias/[...partes]",
                params: { partes: anterior.partes },
              })
            }
          />
        ) : null}
        {proxima ? (
          <Button
            title={`Próxima: ${proxima.titulo}`}
            onPress={() =>
              router.replace({ pathname: "/guias/[...partes]", params: { partes: proxima.partes } })
            }
          />
        ) : null}
      </View>
    </Screen>
  );
}

export default function GuiaScreen() {
  const params = useLocalSearchParams<{ partes: string | string[] }>();
  const partes = toPartes(params.partes);
  const guia = partes.length === 1 ? findGuia(partes[0] ?? "") : null;
  const pagina = partes.length > 1 ? findPagina(partes) : null;

  if (guia) {
    return <IndiceDoGuia guia={guia} />;
  }
  if (pagina) {
    return <Leitura pagina={pagina} />;
  }
  return (
    <Screen edges={[]}>
      <ThemedText themeColor="textSecondary">
        Esta página dos guias não existe mais. Ela pode ter sido renomeada.
      </ThemedText>
      <Button title="Ver todos os guias" onPress={() => router.replace("/guias")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.one },
  block: { gap: Spacing.two },
  pager: { gap: Spacing.two, marginTop: Spacing.three },
});
