import { router, Stack, useLocalSearchParams } from "expo-router";
import { Alert, Share, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { MarkdownText } from "@/components/ui/markdown-text";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useEntidadesGerenciaveis, useExcluirVaga, useVaga } from "@/hooks/use-vagas";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { safeUrl } from "@/lib/entidades/entidades";
import { openLink } from "@/lib/open-link";
import { TIPO_VAGA_LABEL, isEncerrada, prazoLabel, shareMessage } from "@/lib/vagas/vagas";

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (!itens.length) {
    return null;
  }
  return (
    <View style={styles.block}>
      <ThemedText type="smallBold" accessibilityRole="header">
        {titulo}
      </ThemedText>
      {itens.map((item, index) => (
        <ThemedText key={index}>• {item}</ThemedText>
      ))}
    </View>
  );
}

export default function VagaScreen() {
  const theme = useTheme();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const { data: vaga, isPending, error, refetch } = useVaga(id);
  const { podeGerenciar } = useEntidadesGerenciaveis();
  const excluir = useExcluirVaga();

  if (!vaga) {
    const notFound = isApiError(error) && error.status === 404;
    return (
      <Screen edges={[]}>
        {isPending ? (
          <ThemedText themeColor="textSecondary">Carregando vaga...</ThemedText>
        ) : notFound ? (
          <>
            <ThemedText themeColor="textSecondary">
              Esta vaga não existe mais. Ela pode ter sido removida pela entidade.
            </ThemedText>
            <Button title="Ver vagas abertas" onPress={() => router.replace("/vagas")} />
          </>
        ) : (
          <>
            <FormMessage
              type="error"
              message={getErrorMessage(error, "Não foi possível carregar a vaga.")}
            />
            <Button title="Tentar novamente" onPress={() => void refetch()} />
          </>
        )}
      </Screen>
    );
  }

  const encerrada = isEncerrada(vaga);
  const confirmarExclusao = () =>
    Alert.alert("Excluir vaga?", "Ela sai do mural para todos. Não dá para desfazer pelo app.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => excluir.mutate(vaga.id, { onSuccess: () => router.replace("/vagas") }),
      },
    ]);
  const inscricao = safeUrl(vaga.linkInscricao);
  const slug = vaga.entidade.slug;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: TIPO_VAGA_LABEL[vaga.tipoVaga] }} />

      <View style={styles.block}>
        <ThemedText type="subtitle">{vaga.titulo}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[TIPO_VAGA_LABEL[vaga.tipoVaga], vaga.salario].filter(Boolean).join(" · ")}
        </ThemedText>
        <View
          accessible
          accessibilityRole={encerrada ? "alert" : undefined}
          style={[
            styles.prazo,
            {
              borderColor: encerrada ? theme.danger : theme.accent,
              backgroundColor: theme.backgroundElement,
            },
          ]}
        >
          <ThemedText type="smallBold" style={{ color: encerrada ? theme.danger : theme.accent }}>
            {prazoLabel(vaga.dataFinalizacao)}
          </ThemedText>
        </View>
        {vaga.areas.length ? (
          <ThemedText type="small" themeColor="accent">
            {vaga.areas.join(" · ")}
          </ThemedText>
        ) : null}
      </View>

      {inscricao && !encerrada ? (
        <Button
          title="Inscrever-se"
          accessibilityHint="Abre o formulário de inscrição no navegador"
          onPress={() => openLink(inscricao)}
        />
      ) : null}
      <Button
        title="Compartilhar vaga"
        variant="secondary"
        onPress={() => void Share.share({ message: shareMessage(vaga) })}
      />

      <View style={styles.entidade}>
        <Avatar uri={vaga.entidade.urlFoto} nome={vaga.entidade.nome} size={44} />
        <View style={styles.entidadeText}>
          <ThemedText type="smallBold">{vaga.entidade.nome}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Publicada por {vaga.publicador.nome}
          </ThemedText>
        </View>
      </View>
      {slug ? (
        <Button
          title={`Ver perfil de ${vaga.entidade.nome}`}
          variant="ghost"
          onPress={() => router.push({ pathname: "/entidades/[slug]", params: { slug } })}
        />
      ) : null}

      {podeGerenciar(vaga.entidade.id) ? (
        <View style={styles.block}>
          <FormMessage
            type="error"
            message={
              excluir.isError
                ? getErrorMessage(excluir.error, "Não foi possível excluir a vaga.")
                : undefined
            }
          />
          <Button
            title="Excluir vaga"
            variant="danger"
            accessibilityHint={`Você administra ${vaga.entidade.nome}`}
            loading={excluir.isPending}
            onPress={confirmarExclusao}
          />
        </View>
      ) : null}

      <MarkdownText text={vaga.descricao} />
      <Lista titulo="Responsabilidades" itens={vaga.responsabilidades} />
      <Lista titulo="Requisitos" itens={vaga.requisitos} />
      <Lista titulo="Etapas do processo" itens={vaga.etapasProcesso} />
      {vaga.sobreEmpresa ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Sobre
          </ThemedText>
          <MarkdownText text={vaga.sobreEmpresa} />
        </View>
      ) : null}
      {vaga.informacoesAdicionais ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Informações adicionais
          </ThemedText>
          <MarkdownText text={vaga.informacoesAdicionais} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
  prazo: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  entidade: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  entidadeText: { flex: 1 },
});
