import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { DisciplinasSemestreList } from "@/components/schedule/disciplinas-semestre-list";
import { NextClassCard } from "@/components/schedule/next-class-card";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { WeeklySchedule } from "@/components/schedule/weekly-schedule";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useCalendarioAcademico } from "@/hooks/use-calendario-academico";
import { useEditarDisciplinas } from "@/hooks/use-editar-disciplinas";
import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { useSalas } from "@/hooks/use-salas";
import { getErrorMessage } from "@/lib/api/api-error";
import { compartilharIcs } from "@/lib/schedule/exportar-ics";
import { buildWeeklySchedule, getProximaAula } from "@/lib/schedule/horario";
import { gerarIcs } from "@/lib/schedule/ics";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

export default function DisciplinasScreen() {
  const { disciplinas, data, isPending, isError, error, isOffline, lastUpdated, refetch } =
    useMinhasDisciplinas();
  const salas = useSalas(disciplinas);
  const { semestre } = useCalendarioAcademico();
  const { remover, isSaving } = useEditarDisciplinas();
  const [mensagem, setMensagem] = useState<{ type: "success" | "error"; text: string }>();
  const dias = useMemo(() => buildWeeklySchedule(disciplinas), [disciplinas]);
  const proxima = useMemo(() => getProximaAula(disciplinas), [disciplinas]);
  const temHorario = dias.length > 0;

  function confirmarRemocao(disciplina: DisciplinaSemestre) {
    Alert.alert(
      "Remover disciplina?",
      `${disciplina.disciplinaNome} sai da sua grade no app e no site.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: () => {
            setMensagem(undefined);
            remover(disciplina.id).then(
              () =>
                setMensagem({ type: "success", text: `${disciplina.disciplinaNome} removida.` }),
              err =>
                setMensagem({
                  type: "error",
                  text: getErrorMessage(err, "Não foi possível remover. Verifique sua conexão."),
                })
            );
          },
        },
      ],
      { cancelable: true }
    );
  }

  async function exportar() {
    setMensagem(undefined);
    if (!semestre) {
      setMensagem({
        type: "error",
        text: "As datas do semestre ainda não carregaram. Abra o Calendário e tente de novo.",
      });
      return;
    }
    try {
      await compartilharIcs(gerarIcs(disciplinas, semestre, salas));
    } catch (err) {
      setMensagem({
        type: "error",
        text: err instanceof Error ? err.message : "Não foi possível exportar o horário.",
      });
    }
  }

  return (
    <Screen>
      <ThemedText type="title">Minhas Disciplinas</ThemedText>
      <OfflineNotice isOffline={isOffline} lastUpdated={lastUpdated} />

      {isPending ? <ThemedText themeColor="textSecondary">Carregando horário...</ThemedText> : null}

      {isError && !data ? (
        <>
          <FormMessage
            type="error"
            message={getErrorMessage(error, "Não foi possível carregar seu horário.")}
          />
          <Button title="Tentar novamente" onPress={() => void refetch()} />
        </>
      ) : null}

      {data ? (
        <>
          <View style={styles.actions}>
            <Button
              title="Adicionar disciplina"
              onPress={() => router.push("/turmas/adicionar")}
              style={styles.action}
            />
            {temHorario ? (
              <Button
                title="Exportar para agenda"
                variant="secondary"
                onPress={() => void exportar()}
                style={styles.action}
              />
            ) : null}
          </View>
          {mensagem ? <FormMessage type={mensagem.type} message={mensagem.text} /> : null}
          <NextClassCard aula={proxima} sala={proxima ? salas[proxima.disciplina.id] : null} />
          <WeeklySchedule dias={dias} salas={salas} />
          {disciplinas.length > 0 ? (
            <>
              <ThemedText type="subtitle">Disciplinas do semestre</ThemedText>
              <DisciplinasSemestreList
                disciplinas={disciplinas}
                disabled={isSaving}
                onRemover={confirmarRemocao}
              />
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  action: { flexGrow: 1 },
});
