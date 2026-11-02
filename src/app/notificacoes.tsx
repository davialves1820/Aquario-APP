import { StyleSheet, Switch, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Spacing } from "@/constants/theme";
import {
  mensagemDeErroPush,
  usePushPreferencias,
  useSalvarPushPreferencias,
} from "@/hooks/use-push";
import { useTheme } from "@/hooks/use-theme";
import { SEM_NOTIFICACOES, pushDisponivel } from "@/lib/notifications/push";
import type { PushCategoria } from "@/types/push";

const CATEGORIAS: { value: PushCategoria; titulo: string; descricao: string }[] = [
  {
    value: "prazos",
    titulo: "Prazos acadêmicos",
    descricao: "Na véspera de matrícula, trancamento e outros eventos do calendário, às 8h.",
  },
  {
    value: "vagas",
    titulo: "Novas vagas",
    descricao: "Quando uma entidade publica estágio, pesquisa, voluntariado ou emprego.",
  },
  {
    value: "entidades",
    titulo: "Novidades das entidades",
    descricao: "Quando um laboratório, grupo ou liga publica um projeto.",
  },
];

export default function NotificacoesScreen() {
  const theme = useTheme();
  const disponivel = pushDisponivel();
  const { data, isPending, isError, refetch } = usePushPreferencias();
  const salvar = useSalvarPushPreferencias();
  const atuais =
    salvar.isPending && salvar.variables
      ? salvar.variables
      : (data?.preferencias ?? SEM_NOTIFICACOES);

  const alternar = (categoria: PushCategoria, valor: boolean) =>
    salvar.mutate({ ...atuais, [categoria]: valor });

  return (
    <Screen edges={[]}>
      <ThemedText>
        Escolha o que o Aquário pode avisar neste celular. Nada é enviado sem você ligar uma opção,
        e você pode desligar a qualquer momento. Ao sair da conta, este celular para de receber os
        avisos dela.
      </ThemedText>

      {!disponivel ? (
        <View
          accessible
          accessibilityRole="alert"
          style={[
            styles.aviso,
            { borderColor: theme.accent, backgroundColor: theme.backgroundElement },
          ]}
        >
          <ThemedText type="smallBold">
            As notificações push ainda não estão disponíveis nesta versão do app.
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Os lembretes que você agenda no Calendário continuam funcionando.
          </ThemedText>
        </View>
      ) : null}

      {isError && !data ? (
        <>
          <FormMessage type="error" message="Não foi possível carregar suas preferências." />
          <Button title="Tentar novamente" onPress={() => void refetch()} />
        </>
      ) : null}

      <View style={styles.lista}>
        {CATEGORIAS.map(categoria => (
          <View key={categoria.value} style={[styles.item, { borderColor: theme.border }]}>
            <View style={styles.texto}>
              <ThemedText type="smallBold">{categoria.titulo}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {categoria.descricao}
              </ThemedText>
            </View>
            <Switch
              accessibilityLabel={categoria.titulo}
              accessibilityHint={categoria.descricao}
              value={atuais[categoria.value]}
              disabled={!disponivel || isPending || salvar.isPending}
              onValueChange={valor => alternar(categoria.value, valor)}
              trackColor={{ true: theme.primary, false: theme.border }}
            />
          </View>
        ))}
      </View>

      <FormMessage
        type="error"
        message={salvar.isError ? mensagemDeErroPush(salvar.error) : undefined}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  aviso: { borderWidth: 1, borderRadius: 8, padding: Spacing.three, gap: Spacing.one },
  lista: { gap: Spacing.two },
  item: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  texto: { flex: 1, gap: Spacing.half },
});
