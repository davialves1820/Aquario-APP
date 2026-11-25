import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, FlatList, StyleSheet, View } from "react-native";

import { TurmaOfertaCard } from "@/components/schedule/turma-oferta-card";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useEditarDisciplinas } from "@/hooks/use-editar-disciplinas";
import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { useOfertaSaci } from "@/hooks/use-salas";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage } from "@/lib/api/api-error";
import { encontrarConflitos } from "@/lib/schedule/conflitos";
import { filtrarTurmas } from "@/lib/schedule/oferta";
import type { SaciTurma } from "@/types/saci";

/** Confirmação para adicionar uma turma que choca com outra da grade. */
function confirmarConflito(nomes: string): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      "Conflito de horário",
      `Esta turma tem horário em comum com ${nomes}. Adicionar mesmo assim?`,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: "Adicionar", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export default function AdicionarTurmaScreen() {
  const theme = useTheme();
  const oferta = useOfertaSaci();
  const { disciplinas } = useMinhasDisciplinas();
  const { adicionar, isSaving } = useEditarDisciplinas();
  const [busca, setBusca] = useState("");
  const [mensagem, setMensagem] = useState<{ type: "success" | "error"; text: string }>();

  const turmas = useMemo(
    () => filtrarTurmas(oferta.data?.turmas ?? [], busca),
    [oferta.data, busca]
  );

  const onAdicionar = useCallback(
    async (turma: SaciTurma) => {
      const nome = turma.nome || turma.codigo;
      const naGrade = disciplinas.find(d => d.disciplinaCodigo === turma.codigo);
      const conflitos = encontrarConflitos(turma.horario, disciplinas, naGrade?.id);
      if (conflitos.length > 0) {
        const ok = await confirmarConflito(conflitos.map(c => c.disciplinaNome).join(", "));
        if (!ok) {
          return;
        }
      }
      setMensagem(undefined);
      try {
        const resposta = await adicionar({
          codigoDisciplina: turma.codigo,
          turma: turma.turma,
          docente: turma.docente || null,
          horario: turma.horario,
          codigoPaas: turma.id,
        });
        if (resposta.skippedCodigos?.includes(turma.codigo)) {
          setMensagem({
            type: "error",
            text: `${nome} ainda não está cadastrada no Aquário e não pôde ser adicionada.`,
          });
        } else {
          setMensagem({
            type: "success",
            text: naGrade ? `Turma de ${nome} trocada.` : `${nome} adicionada à sua grade.`,
          });
        }
      } catch (error) {
        setMensagem({
          type: "error",
          text: getErrorMessage(error, "Não foi possível salvar. Verifique sua conexão."),
        });
      }
    },
    [adicionar, disciplinas]
  );

  const renderItem = useCallback(
    ({ item }: { item: SaciTurma }) => {
      const naGrade = disciplinas.find(d => d.disciplinaCodigo === item.codigo) ?? null;
      return (
        <TurmaOfertaCard
          turma={item}
          naGrade={naGrade}
          conflitos={encontrarConflitos(item.horario, disciplinas, naGrade?.id)}
          disabled={isSaving}
          onAdicionar={turma => void onAdicionar(turma)}
        />
      );
    },
    [disciplinas, isSaving, onAdicionar]
  );

  const manual = (
    <Button
      title="Cadastrar horário manualmente"
      variant="ghost"
      onPress={() => router.push("/turmas/manual")}
    />
  );

  const header = (
    <View style={styles.header}>
      <ThemedText themeColor="textSecondary">
        Turmas ofertadas{oferta.data?.semestre ? ` em ${oferta.data.semestre}` : ""}
        {oferta.sigla ? ` no ${oferta.sigla}` : ""}, com horário e sala.
      </ThemedText>
      <TextField
        label="Buscar turma"
        placeholder="Disciplina, código, docente ou sala"
        value={busca}
        onChangeText={setBusca}
        autoCorrect={false}
        returnKeyType="search"
      />
      {mensagem ? <FormMessage type={mensagem.type} message={mensagem.text} /> : null}
      {oferta.data ? (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {turmas.length === 1 ? "1 turma" : `${turmas.length} turmas`}
        </ThemedText>
      ) : null}
      {manual}
    </View>
  );

  let empty: React.ReactElement;
  if (oferta.isPending && oferta.fetchStatus !== "idle") {
    empty = <ThemedText themeColor="textSecondary">Carregando oferta de turmas...</ThemedText>;
  } else if (!oferta.data) {
    empty = (
      <View style={styles.header}>
        <FormMessage
          type="error"
          message="A oferta de turmas do SACI não está disponível agora. Tente de novo ou cadastre o horário manualmente."
        />
        <Button title="Tentar novamente" onPress={() => void oferta.refetch()} />
      </View>
    );
  } else {
    empty = <ThemedText themeColor="textSecondary">Nenhuma turma encontrada.</ThemedText>;
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      data={turmas}
      keyExtractor={item => String(item.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={10}
      windowSize={7}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.three, marginBottom: Spacing.one },
});
