import Constants from "expo-constants";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { Linking, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import {
  APP_REPO_URL,
  AQUARIO_REPO_URL,
  PRIVACY_POLICY_URL,
  SITE_URL,
  SUPPORT_EMAIL,
} from "@/constants/app";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/** Os mesmos problemas e soluções da página "Sobre" do site. */
const PROBLEMAS = [
  "Falta de informação centralizada",
  "Excesso de locais para buscar informações",
  "Dificuldade de comunicação entre alunos, professores e laboratórios",
  "Vagas perdidas em e-mails",
  "Projetos sem visibilidade",
];

const SOLUCOES = [
  "Informações centralizadas em um só lugar",
  "Comunicação eficiente e organizada",
  "Facilidade de acesso a oportunidades",
  "Melhor organização de vagas e projetos",
  "Comunidade conectada e colaborativa",
];

/** Versão do app (app.json), ou `null` quando o manifesto não está disponível. */
export function versaoDoApp(): string | null {
  return Constants.expoConfig?.version ?? null;
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="subtitle">{titulo}</ThemedText>
      {itens.map(item => (
        <ThemedText key={item}>• {item}</ThemedText>
      ))}
    </View>
  );
}

export default function SobreScreen() {
  const versao = versaoDoApp();
  const abrir = (url: string) => void WebBrowser.openBrowserAsync(url);

  return (
    <Screen edges={[]}>
      <View style={styles.cabecalho}>
        <Image
          source={require("@/assets/images/splash-icon.png")}
          style={styles.logo}
          accessibilityIgnoresInvertColors
          accessible={false}
        />
        <ThemedText type="title">Aquário</ThemedText>
      </View>
      <ThemedText>
        A plataforma do Centro de Informática da UFPB que centraliza guias, entidades, projetos,
        vagas e calendário acadêmico em um só lugar.
      </ThemedText>

      <Lista titulo="O problema" itens={PROBLEMAS} />
      <Lista titulo="A solução" itens={SOLUCOES} />

      <ThemedText type="subtitle">Quem faz</ThemedText>
      <ThemedText>
        O Aquário é feito por estudantes do CI. Este aplicativo complementa o site e foi
        desenvolvido pela equipe da disciplina de Gerência de Projetos de Software (2026.2), em
        conjunto com o time do Aquário. Não é um aplicativo oficial da UFPB.
      </ThemedText>
      <ThemedText>
        O site e o app são open source, sob a licença MIT: qualquer pessoa pode ler o código,
        sugerir melhorias e contribuir.
      </ThemedText>

      <View style={styles.botoes}>
        <Button title="Abrir o site" variant="secondary" onPress={() => abrir(SITE_URL)} />
        <Button
          title="Código do app no GitHub"
          variant="ghost"
          onPress={() => abrir(APP_REPO_URL)}
        />
        <Button
          title="Código do site no GitHub"
          variant="ghost"
          onPress={() => abrir(AQUARIO_REPO_URL)}
        />
        <Button
          title="Política de privacidade"
          variant="ghost"
          onPress={() => abrir(PRIVACY_POLICY_URL)}
        />
        <Button
          title="Fale com a gente"
          variant="ghost"
          accessibilityHint={`Envia um e-mail para ${SUPPORT_EMAIL}`}
          onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
        />
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={styles.versao}>
        {versao ? `Versão ${versao}` : "Versão desconhecida"} · {SUPPORT_EMAIL}
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cabecalho: {
    alignItems: "center",
    gap: Spacing.two,
  },
  logo: {
    width: 88,
    height: 88,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    gap: Spacing.one,
  },
  botoes: {
    gap: Spacing.two,
  },
  versao: {
    textAlign: "center",
  },
});
