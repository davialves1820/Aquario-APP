import { useMemo } from "react";

import { SearchEntry } from "@/components/busca/search-entry";
import { NextClassCard } from "@/components/schedule/next-class-card";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { useSalas } from "@/hooks/use-salas";
import { useAuth } from "@/lib/auth/auth-provider";
import { getProximaAula } from "@/lib/schedule/horario";

export default function HomeScreen() {
  const { usuario } = useAuth();
  const { disciplinas, data, isOffline, lastUpdated } = useMinhasDisciplinas();
  const salas = useSalas(disciplinas);
  const proxima = useMemo(() => getProximaAula(disciplinas), [disciplinas]);
  const primeiroNome = usuario?.nome.split(" ")[0];

  return (
    <Screen>
      <ThemedText type="title">{primeiroNome ? `Olá, ${primeiroNome}!` : "Olá!"}</ThemedText>
      <SearchEntry />
      <OfflineNotice isOffline={isOffline} lastUpdated={lastUpdated} />
      {data ? (
        <NextClassCard aula={proxima} sala={proxima ? salas[proxima.disciplina.id] : null} />
      ) : (
        <ThemedText themeColor="textSecondary">
          Sua próxima aula, avisos e atalhos aparecerão aqui.
        </ThemedText>
      )}
    </Screen>
  );
}
