import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { VagaCard } from "@/components/vagas/vaga-card";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { FormMessage } from "@/components/ui/form-message";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useEntidadesGerenciaveis, useVagas } from "@/hooks/use-vagas";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  CATEGORIAS,
  TIPO_VAGA_LABEL,
  filterVagas,
  tiposPresentes,
  type CategoriaEntidade,
} from "@/lib/vagas/vagas";
import type { TipoVaga, Vaga } from "@/types/vaga";

export default function VagasScreen() {
  const theme = useTheme();
  const { data, isPending, isError, error, refetch, isRefetching } = useVagas();
  const { entidades: gerenciaveis } = useEntidadesGerenciaveis();
  const divulgar =
    gerenciaveis.length > 0 ? (
      <Button
        title="Divulgar vaga"
        variant="secondary"
        onPress={() => router.push("/vagas/nova")}
      />
    ) : null;
  const [tipo, setTipo] = useState<TipoVaga | null>(null);
  const [categoria, setCategoria] = useState<CategoriaEntidade | null>(null);

  const vagas = useMemo(
    () => filterVagas(data ?? [], { tipo, categoria }),
    [data, tipo, categoria]
  );
  const abertas = useMemo(() => filterVagas(data ?? [], { tipo: null, categoria: null }), [data]);
  const opcoesTipo = useMemo(
    () => [
      { value: null, label: "Todos" },
      ...tiposPresentes(abertas).map(value => ({ value, label: TIPO_VAGA_LABEL[value] })),
    ],
    [abertas]
  );
  const opcoesCategoria = [
    { value: null, label: "Todas" },
    ...CATEGORIAS.map(({ value, label }) => ({ value, label })),
  ];
  const renderItem = useCallback(
    ({ item }: { item: Vaga }) => (
      <VagaCard
        vaga={item}
        onPress={() => router.push({ pathname: "/vagas/[id]", params: { id: item.id } })}
      />
    ),
    []
  );

  const filtrando = tipo !== null || categoria !== null;
  const header = abertas.length ? (
    <View style={styles.header}>
      {divulgar}
      <View style={styles.filtro}>
        <ThemedText type="smallBold" accessibilityRole="header">
          Tipo de vaga
        </ThemedText>
        <FilterChips options={opcoesTipo} selected={tipo} onSelect={setTipo} />
      </View>
      <View style={styles.filtro}>
        <ThemedText type="smallBold" accessibilityRole="header">
          Entidade
        </ThemedText>
        <FilterChips options={opcoesCategoria} selected={categoria} onSelect={setCategoria} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
        {vagas.length === 1 ? "1 vaga aberta" : `${vagas.length} vagas abertas`}
      </ThemedText>
    </View>
  ) : (
    (divulgar ?? undefined)
  );

  let empty: React.ReactElement;
  if (isPending) {
    empty = <ThemedText themeColor="textSecondary">Carregando vagas...</ThemedText>;
  } else if (isError && !data) {
    empty = (
      <View style={styles.header}>
        <FormMessage
          type="error"
          message={getErrorMessage(error, "Não foi possível carregar as vagas.")}
        />
        <Button title="Tentar novamente" onPress={() => void refetch()} />
      </View>
    );
  } else if (filtrando) {
    empty = (
      <View style={styles.header}>
        <ThemedText themeColor="textSecondary">Nenhuma vaga com esses filtros.</ThemedText>
        <Button
          title="Limpar filtros"
          variant="secondary"
          onPress={() => {
            setTipo(null);
            setCategoria(null);
          }}
        />
      </View>
    );
  } else {
    empty = (
      <ThemedText themeColor="textSecondary">
        Nenhuma vaga aberta no momento. As entidades do CI publicam estágios, pesquisa e
        voluntariado aqui; volte mais tarde.
      </ThemedText>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      data={vagas}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.three, marginBottom: Spacing.one },
  filtro: { gap: Spacing.one },
});
