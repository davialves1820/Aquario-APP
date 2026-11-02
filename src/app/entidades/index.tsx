import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { EntidadeCard } from "@/components/entidades/entidade-card";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useEntidades } from "@/hooks/use-entidades";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage } from "@/lib/api/api-error";
import { TIPO_LABEL, filterEntidades, tiposPresentes } from "@/lib/entidades/entidades";
import type { Entidade, TipoEntidade } from "@/types/entidade";

export default function EntidadesScreen() {
  const theme = useTheme();
  const { data, isPending, isError, error, refetch, isRefetching } = useEntidades();
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<TipoEntidade | null>(null);

  const entidades = useMemo(() => filterEntidades(data ?? [], busca, tipo), [data, busca, tipo]);
  const opcoes = useMemo(
    () => [
      { value: null, label: "Todas" },
      ...tiposPresentes(data ?? []).map(value => ({ value, label: TIPO_LABEL[value] })),
    ],
    [data]
  );
  const abrir = useCallback(
    (slug: string) => router.push({ pathname: "/entidades/[slug]", params: { slug } }),
    []
  );
  const renderItem = useCallback(
    ({ item }: { item: Entidade }) => (
      <EntidadeCard entidade={item} onPress={() => abrir(item.slug)} />
    ),
    [abrir]
  );

  const header = (
    <View style={styles.header}>
      <TextField
        label="Buscar entidade"
        placeholder="Nome ou área"
        value={busca}
        onChangeText={setBusca}
        autoCorrect={false}
        returnKeyType="search"
      />
      {data ? <FilterChips options={opcoes} selected={tipo} onSelect={setTipo} /> : null}
      {data ? (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {entidades.length === 1 ? "1 entidade" : `${entidades.length} entidades`}
        </ThemedText>
      ) : null}
    </View>
  );

  let empty: React.ReactElement | null = null;
  if (isPending) {
    empty = <ThemedText themeColor="textSecondary">Carregando entidades...</ThemedText>;
  } else if (isError && !data) {
    empty = (
      <View style={styles.header}>
        <FormMessage
          type="error"
          message={getErrorMessage(error, "Não foi possível carregar as entidades.")}
        />
        <Button title="Tentar novamente" onPress={() => void refetch()} />
      </View>
    );
  } else {
    empty = <ThemedText themeColor="textSecondary">Nenhuma entidade encontrada.</ThemedText>;
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      data={entidades}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      initialNumToRender={12}
      windowSize={7}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.three, marginBottom: Spacing.one },
});
