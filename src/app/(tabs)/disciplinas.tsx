import { useMemo } from "react";

import { NextClassCard } from "@/components/schedule/next-class-card";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { WeeklySchedule } from "@/components/schedule/weekly-schedule";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { useSalas } from "@/hooks/use-salas";
import { getErrorMessage } from "@/lib/api/api-error";
import { buildWeeklySchedule, getProximaAula } from "@/lib/schedule/horario";

export default function DisciplinasScreen() {
  const { disciplinas, data, isPending, isError, error, isOffline, lastUpdated, refetch } =
    useMinhasDisciplinas();
  const salas = useSalas(disciplinas);
  const dias = useMemo(() => buildWeeklySchedule(disciplinas), [disciplinas]);
  const proxima = useMemo(() => getProximaAula(disciplinas), [disciplinas]);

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
          <NextClassCard aula={proxima} sala={proxima ? salas[proxima.disciplina.id] : null} />
          <WeeklySchedule dias={dias} salas={salas} />
        </>
      ) : null}
    </Screen>
  );
}
