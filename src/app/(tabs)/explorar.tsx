import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { SearchEntry } from "@/components/busca/search-entry";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { SIGAA_CAIU_URL } from "@/constants/app";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Item = {
  title: string;
  description: string;
  icon: ComponentProps<typeof MaterialIcons>["name"];
  /** `null` enquanto o módulo não foi implementado. */
  href: Href | null;
  /** Página externa, aberta no navegador (no lugar de `href`). */
  url?: string;
};

const ITEMS: Item[] = [
  {
    title: "Grade curricular",
    description: "Disciplinas por período, pré-requisitos e o que já está liberado.",
    icon: "account-tree",
    href: "/grade",
  },
  {
    title: "Planejador de matrícula",
    description: "Monte combinações de turmas sem conflito para o próximo semestre.",
    icon: "event-note",
    href: "/planejador",
  },
  {
    title: "Entidades e projetos",
    description: "Laboratórios, grupos, ligas, empresas juniores e seus projetos.",
    icon: "groups",
    href: "/entidades",
  },
  {
    title: "Projetos",
    description: "Todos os projetos publicados no CI, com busca, filtros e ordenação.",
    icon: "lightbulb",
    href: "/projetos",
  },
  {
    title: "Mapas do CI",
    description: "Encontre salas, laboratórios e professores. Funciona sem internet.",
    icon: "map",
    href: "/mapas",
  },
  {
    title: "Guias",
    description: "O curso, grupos, bolsas, salas e transporte. Funciona sem internet.",
    icon: "menu-book",
    href: "/guias",
  },
  {
    title: "Vagas",
    description: "Estágio, pesquisa, voluntariado e emprego publicados pelas entidades.",
    icon: "work",
    href: "/vagas",
  },
  {
    title: "SIGAA Caiu?",
    description: "Veja se o SIGAA está online, lento ou fora do ar. Abre no navegador.",
    icon: "monitor-heart",
    href: null,
    url: SIGAA_CAIU_URL,
  },
];

export default function ExplorarScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <ThemedText type="title">Explorar</ThemedText>
      <SearchEntry />
      {ITEMS.map(item => {
        const disabled = item.href === null && !item.url;
        return (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityLabel={disabled ? `${item.title}, em breve` : item.title}
            accessibilityState={{ disabled }}
            disabled={disabled}
            accessibilityHint={item.url ? "Abre no navegador" : undefined}
            onPress={() => {
              if (item.url) {
                void WebBrowser.openBrowserAsync(item.url);
              } else if (item.href) {
                router.push(item.href);
              }
            }}
            style={({ pressed }) => [
              styles.card,
              { borderColor: theme.border, backgroundColor: theme.backgroundElement },
              (pressed || disabled) && styles.dimmed,
            ]}
          >
            <MaterialIcons name={item.icon} size={28} color={theme.primary} />
            <View style={styles.text}>
              <ThemedText type="smallBold">{item.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {disabled ? "Em breve" : item.description}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  text: { flex: 1, gap: Spacing.half },
  dimmed: { opacity: 0.6 },
});
