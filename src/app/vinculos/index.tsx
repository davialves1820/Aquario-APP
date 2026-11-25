import { useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { VinculoRow } from "@/components/perfil/vinculo-row";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useEntidades } from "@/hooks/use-entidades";
import { useEditarVinculos, useMeusVinculos } from "@/hooks/use-perfil";
import { getErrorMessage } from "@/lib/api/api-error";
import { parseMesAno, separarVinculos } from "@/lib/perfil/vinculos";
import type { Vinculo } from "@/types/usuario";

type Mensagem = { type: "success" | "error"; text: string };

/** Vínculos do usuário com entidades do CI: adicionar, encerrar e remover. */
export default function VinculosScreen() {
  const { data, isPending, isError, error, refetch } = useMeusVinculos();
  const entidades = useEntidades();
  const { adicionar, encerrar, remover, isSaving } = useEditarVinculos();
  const [entidadeId, setEntidadeId] = useState("");
  const [inicio, setInicio] = useState("");
  const [mensagem, setMensagem] = useState<Mensagem>();

  const { atuais, anteriores } = useMemo(() => separarVinculos(data ?? []), [data]);
  const opcoes = useMemo(
    () =>
      (entidades.data ?? [])
        .map(entidade => ({ value: entidade.id, label: entidade.nome }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [entidades.data]
  );

  async function salvar() {
    const startedAt = parseMesAno(inicio);
    if (!entidadeId) {
      setMensagem({ type: "error", text: "Escolha a entidade." });
      return;
    }
    if (!startedAt) {
      setMensagem({ type: "error", text: "Informe o início no formato MM/AAAA, ex.: 03/2025." });
      return;
    }
    setMensagem(undefined);
    try {
      await adicionar.mutateAsync({ entidadeId, startedAt });
      setEntidadeId("");
      setInicio("");
      setMensagem({ type: "success", text: "Vínculo adicionado." });
    } catch (err) {
      setMensagem({ type: "error", text: getErrorMessage(err, "Não foi possível adicionar.") });
    }
  }

  function confirmar(
    titulo: string,
    texto: string,
    acao: string,
    executar: () => Promise<unknown>
  ) {
    Alert.alert(titulo, texto, [
      { text: "Cancelar", style: "cancel" },
      {
        text: acao,
        style: "destructive",
        onPress: () => {
          setMensagem(undefined);
          executar().catch(err =>
            setMensagem({ type: "error", text: getErrorMessage(err, "Não foi possível salvar.") })
          );
        },
      },
    ]);
  }

  const onEncerrar = (vinculo: Vinculo) =>
    confirmar(
      "Encerrar vínculo?",
      `Seu vínculo com ${vinculo.entidade.nome} passa a constar como encerrado hoje.`,
      "Encerrar",
      () => encerrar.mutateAsync({ id: vinculo.id, endedAt: new Date().toISOString() })
    );

  const onRemover = (vinculo: Vinculo) =>
    confirmar(
      "Remover vínculo?",
      `O vínculo com ${vinculo.entidade.nome} sai do seu perfil e da página da entidade.`,
      "Remover",
      () => remover.mutateAsync(vinculo.id)
    );

  return (
    <Screen edges={[]}>
      {mensagem ? <FormMessage type={mensagem.type} message={mensagem.text} /> : null}

      {isPending ? (
        <ThemedText themeColor="textSecondary">Carregando vínculos...</ThemedText>
      ) : null}
      {isError && !data ? (
        <>
          <FormMessage
            type="error"
            message={getErrorMessage(error, "Não foi possível carregar seus vínculos.")}
          />
          <Button title="Tentar novamente" onPress={() => void refetch()} />
        </>
      ) : null}

      {data ? (
        <>
          <ThemedText type="subtitle">Atuais</ThemedText>
          {atuais.length === 0 ? (
            <ThemedText themeColor="textSecondary">Nenhum vínculo atual.</ThemedText>
          ) : (
            atuais.map(vinculo => (
              <VinculoRow
                key={vinculo.id}
                vinculo={vinculo}
                disabled={isSaving}
                onEncerrar={onEncerrar}
                onRemover={onRemover}
              />
            ))
          )}
          {anteriores.length > 0 ? (
            <>
              <ThemedText type="subtitle">Anteriores</ThemedText>
              {anteriores.map(vinculo => (
                <VinculoRow
                  key={vinculo.id}
                  vinculo={vinculo}
                  disabled={isSaving}
                  onRemover={onRemover}
                />
              ))}
            </>
          ) : null}
        </>
      ) : null}

      <View style={styles.form}>
        <ThemedText type="subtitle">Adicionar vínculo</ThemedText>
        <SelectField
          label="Entidade"
          value={entidadeId}
          options={opcoes}
          onChange={setEntidadeId}
          placeholder={entidades.isPending ? "Carregando..." : "Selecione a entidade"}
          disabled={entidades.isPending}
          error={entidades.isError ? "Não foi possível carregar as entidades." : undefined}
        />
        <TextField
          label="Início (MM/AAAA)"
          placeholder="03/2025"
          value={inicio}
          onChangeText={setInicio}
          keyboardType="numbers-and-punctuation"
        />
        <Button
          title="Adicionar vínculo"
          onPress={() => void salvar()}
          loading={adicionar.isPending}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three, marginTop: Spacing.three },
});
