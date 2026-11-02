import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { NavRow } from "@/components/guias/nav-row";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/auth/auth-provider";
import { guiaDoCurso, guiasData } from "@/lib/guias/guias";
import type { Guia } from "@/types/guia";

function resumo(guia: Guia): string {
  const total = guia.secoes.reduce((n, secao) => n + 1 + secao.subsecoes.length, 0);
  return total === 1 ? "1 página" : `${total} páginas`;
}

const abrir = (guia: Guia) =>
  router.push({ pathname: "/guias/[...partes]", params: { partes: [guia.slug] } });

export default function GuiasScreen() {
  const { usuario } = useAuth();
  const doCurso = guiaDoCurso(usuario?.curso.nome);
  const outros = guiasData.guias.filter(guia => guia !== doCurso);

  return (
    <Screen edges={[]}>
      <ThemedText themeColor="textSecondary">
        Tudo o que o CI tem para quem está chegando: o curso, os grupos, bolsas, salas e transporte.
        Funciona sem internet.
      </ThemedText>

      {doCurso ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Seu curso
          </ThemedText>
          <NavRow
            title={doCurso.titulo}
            subtitle={resumo(doCurso)}
            onPress={() => abrir(doCurso)}
          />
        </View>
      ) : null}

      <View style={styles.block}>
        <ThemedText type="smallBold" accessibilityRole="header">
          {doCurso ? "Outros guias" : "Guias"}
        </ThemedText>
        {outros.map(guia => (
          <NavRow
            key={guia.slug}
            title={guia.titulo}
            subtitle={resumo(guia)}
            onPress={() => abrir(guia)}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
});
