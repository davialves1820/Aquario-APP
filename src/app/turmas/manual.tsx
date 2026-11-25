import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useBuscaDisciplinas, useEditarDisciplinas } from "@/hooks/use-editar-disciplinas";
import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage } from "@/lib/api/api-error";
import { encontrarConflitos, formatarHorario } from "@/lib/schedule/conflitos";
import type { DisciplinaBusca } from "@/types/minhas-disciplinas";

/**
 * Cadastro manual: para disciplinas fora da oferta do SACI (outro centro, turma nova).
 * A disciplina precisa existir no Aquário; o horário segue o código do SIGAA (ex.: `35T23`).
 */
export default function HorarioManualScreen() {
  const theme = useTheme();
  const { disciplinas } = useMinhasDisciplinas();
  const { adicionar, isSaving } = useEditarDisciplinas();
  const [busca, setBusca] = useState("");
  const [disciplina, setDisciplina] = useState<DisciplinaBusca | null>(null);
  const [turma, setTurma] = useState("");
  const [docente, setDocente] = useState("");
  const [horario, setHorario] = useState("");
  const [erro, setErro] = useState<string>();
  const resultados = useBuscaDisciplinas(disciplina ? "" : busca);

  const horarioCodigo = horario.trim().toUpperCase();
  const horarioLegivel = formatarHorario(horarioCodigo);
  const naGrade = disciplina
    ? disciplinas.find(d => d.disciplinaCodigo === disciplina.codigo)
    : undefined;
  const conflitos = horarioLegivel
    ? encontrarConflitos(horarioCodigo, disciplinas, naGrade?.id)
    : [];

  async function salvar() {
    if (!disciplina) {
      setErro("Escolha a disciplina.");
      return;
    }
    if (horarioCodigo && !horarioLegivel) {
      setErro("Código de horário inválido. Use o formato do SIGAA, ex.: 35T23.");
      return;
    }
    setErro(undefined);
    try {
      const resposta = await adicionar({
        codigoDisciplina: disciplina.codigo,
        turma: turma.trim() || null,
        docente: docente.trim() || null,
        horario: horarioCodigo || null,
      });
      if (resposta.skippedCodigos?.includes(disciplina.codigo)) {
        setErro("Esta disciplina não pôde ser salva no Aquário.");
        return;
      }
      router.back();
    } catch (error) {
      setErro(getErrorMessage(error, "Não foi possível salvar. Verifique sua conexão."));
    }
  }

  return (
    <Screen edges={[]}>
      {disciplina ? (
        <View style={styles.selected}>
          <View style={styles.flex}>
            <ThemedText type="smallBold">{disciplina.nome}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {disciplina.codigo}
              {naGrade ? " · já na sua grade; salvar substitui a turma" : ""}
            </ThemedText>
          </View>
          <Button title="Trocar" variant="ghost" onPress={() => setDisciplina(null)} />
        </View>
      ) : (
        <View style={styles.group}>
          <TextField
            label="Disciplina"
            placeholder="Código ou nome (mínimo de 2 letras)"
            value={busca}
            onChangeText={setBusca}
            autoCorrect={false}
            returnKeyType="search"
          />
          {resultados.isFetching ? (
            <ThemedText type="small" themeColor="textSecondary">
              Buscando...
            </ThemedText>
          ) : null}
          {resultados.isError ? (
            <FormMessage type="error" message={getErrorMessage(resultados.error)} />
          ) : null}
          {resultados.data?.length === 0 && busca.trim().length >= 2 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nenhuma disciplina encontrada.
            </ThemedText>
          ) : null}
          {(resultados.data ?? []).slice(0, 15).map(item => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.nome}, ${item.codigo}`}
              onPress={() => setDisciplina(item)}
              style={({ pressed }) => [
                styles.option,
                { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}
            >
              <ThemedText>{item.nome}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.codigo}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      )}

      <TextField
        label="Turma (opcional)"
        placeholder="Ex.: 01"
        value={turma}
        onChangeText={setTurma}
        autoCapitalize="characters"
      />
      <TextField
        label="Docente (opcional)"
        value={docente}
        onChangeText={setDocente}
        autoCapitalize="words"
      />
      <TextField
        label="Horário (código do SIGAA)"
        placeholder="Ex.: 35T23"
        value={horario}
        onChangeText={setHorario}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {horarioLegivel ? (
        <ThemedText type="small" themeColor="accent" accessibilityLiveRegion="polite">
          {horarioLegivel}
        </ThemedText>
      ) : null}
      {conflitos.length > 0 ? (
        <FormMessage
          type="error"
          message={`Conflito de horário com ${conflitos.map(c => c.disciplinaNome).join(", ")}.`}
        />
      ) : null}

      <FormMessage type="error" message={erro} />
      <Button title="Salvar na minha grade" onPress={() => void salvar()} loading={isSaving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: Spacing.two },
  selected: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  option: {
    minHeight: MinTouchTarget,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.two,
    justifyContent: "center",
  },
  pressed: { opacity: 0.7 },
});
