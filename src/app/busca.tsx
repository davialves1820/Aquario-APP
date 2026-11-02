import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, Pressable, SectionList, StyleSheet, View } from "react-native";

import { ResultRow } from "@/components/busca/result-row";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Spacing } from "@/constants/theme";
import { useBusca, useBuscasRecentes } from "@/hooks/use-busca";
import { useTheme } from "@/hooks/use-theme";
import { REMOTE_MIN_LENGTH } from "@/lib/api/services/search";
import { LOCAL_MIN_LENGTH, type ResultItem } from "@/lib/busca/busca";

export default function BuscaScreen() {
  const theme = useTheme();
  const [texto, setTexto] = useState("");
  const { sections, carregando, soLocal } = useBusca(texto);
  const { recentes, adicionar, limpar } = useBuscasRecentes();
  const termo = texto.trim();

  const abrir = (item: ResultItem) => {
    adicionar(termo);
    if (item.destino.kind === "app") {
      router.push(item.destino.href);
    } else {
      void WebBrowser.openBrowserAsync(item.destino.url);
    }
  };

  const header = (
    <View style={styles.header}>
      <TextField
        label="Buscar no Aquário"
        placeholder="Entidades, projetos, vagas, disciplinas, guias, salas"
        value={texto}
        onChangeText={setTexto}
        autoFocus
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={() => adicionar(termo)}
        clearButtonMode="while-editing"
      />
      {soLocal ? (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          Sem conexão: mostrando só guias e salas, que ficam no aparelho.
        </ThemedText>
      ) : null}
      {carregando ? (
        <ActivityIndicator accessibilityLabel="Buscando" color={theme.primary} />
      ) : null}
    </View>
  );

  let empty: React.ReactElement | undefined;
  if (termo.length < LOCAL_MIN_LENGTH) {
    empty = recentes.length ? (
      <View style={styles.block}>
        <View style={styles.recentesHeader}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Buscas recentes
          </ThemedText>
          <Button title="Limpar" variant="ghost" onPress={limpar} />
        </View>
        {recentes.map(item => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityLabel={`Buscar ${item}`}
            onPress={() => setTexto(item)}
            style={styles.recente}
          >
            <ThemedText>{item}</ThemedText>
          </Pressable>
        ))}
      </View>
    ) : (
      <ThemedText themeColor="textSecondary">
        Digite pelo menos {REMOTE_MIN_LENGTH} letras para buscar em todo o Aquário.
      </ThemedText>
    );
  } else if (!carregando) {
    empty = (
      <ThemedText themeColor="textSecondary" accessibilityLiveRegion="polite">
        Nada encontrado para “{termo}”.
      </ThemedText>
    );
  }

  return (
    <SectionList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      sections={termo.length >= LOCAL_MIN_LENGTH ? sections : []}
      keyExtractor={item => item.key}
      renderItem={({ item }) => <ResultRow item={item} onPress={() => abrir(item)} />}
      renderSectionHeader={({ section }) => (
        <ThemedText type="smallBold" accessibilityRole="header" style={styles.sectionTitle}>
          {section.title}
        </ThemedText>
      )}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.two, marginBottom: Spacing.two },
  block: { gap: Spacing.one },
  recentesHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  recente: { minHeight: MinTouchTarget, justifyContent: "center" },
  sectionTitle: { marginTop: Spacing.two },
});
