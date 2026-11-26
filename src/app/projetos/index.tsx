import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";

import { ProjetoCard } from "@/components/entidades/projeto-card";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useCatalogoProjetos } from "@/hooks/use-projetos";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  FILTROS,
  ORDENS,
  autorPrincipal,
  type FiltroProjetos,
  type OrdemProjetos,
} from "@/lib/projetos/catalogo";
import type { Projeto } from "@/types/projeto";

const OPCOES_FILTRO = [
  { value: null, label: "Todos" },
  ...FILTROS.map(({ value, label }) => ({ value, label })),
];
const OPCOES_ORDEM = ORDENS.map(({ value, label }) => ({ value, label }));

export default function ProjetosScreen() {
  const theme = useTheme();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroProjetos | null>(null);
  const [ordem, setOrdem] = useState<OrdemProjetos>("recentes");
  const {
    projetos,
    total,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useCatalogoProjetos(busca, filtro, ordem);

  const renderItem = useCallback(
    ({ item }: { item: Projeto }) => (
      <ProjetoCard
        projeto={item}
        autor={autorPrincipal(item)}
        onPress={() => router.push({ pathname: "/projetos/[slug]", params: { slug: item.slug } })}
      />
    ),
    []
  );

  const header = (
    <View style={styles.header}>
      <Button
        title="Publicar projeto"
        variant="secondary"
        onPress={() => router.push("/projetos/novo")}
      />
      <TextField
        label="Buscar projeto"
        placeholder="Título, descrição ou tag"
        value={busca}
        onChangeText={setBusca}
        autoCorrect={false}
        returnKeyType="search"
      />
      <FilterChips options={OPCOES_FILTRO} selected={filtro} onSelect={setFiltro} />
      <FilterChips
        options={OPCOES_ORDEM}
        selected={ordem}
        onSelect={value => setOrdem(value ?? "recentes")}
      />
      {!isPending && !isError ? (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {total === 1 ? "1 projeto" : `${total} projetos`}
        </ThemedText>
      ) : null}
    </View>
  );

  let empty: React.ReactElement;
  if (isPending) {
    empty = <ThemedText themeColor="textSecondary">Carregando projetos...</ThemedText>;
  } else if (isError) {
    empty = (
      <View style={styles.header}>
        <FormMessage
          type="error"
          message={getErrorMessage(error, "Não foi possível carregar os projetos.")}
        />
        <Button title="Tentar novamente" onPress={() => void refetch()} />
      </View>
    );
  } else {
    empty = <ThemedText themeColor="textSecondary">Nenhum projeto encontrado.</ThemedText>;
  }

  return (
    <FlatList
      testID="lista-projetos"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      data={projetos}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={
        isFetchingNextPage ? (
          <ActivityIndicator accessibilityLabel="Carregando mais projetos" />
        ) : undefined
      }
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.5}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onRefresh={() => void refetch()}
      refreshing={isRefetching && !isFetchingNextPage}
      initialNumToRender={8}
      windowSize={7}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.three, marginBottom: Spacing.one },
});
