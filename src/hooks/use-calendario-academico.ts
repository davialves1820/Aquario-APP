import { onlineManager, useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { calendarioAcademicoService } from "@/lib/api/services/calendario-academico";
import { pickSemestre } from "@/lib/calendar/eventos";
import { queryKeys } from "@/lib/query/query-keys";

/**
 * Eventos do semestre letivo em curso (ou o próximo/mais recente). Dois passos: lista os
 * semestres e depois busca o escolhido; ambos ficam no cache em disco, então o calendário abre
 * sem internet. `isOffline` e `lastUpdated` seguem o mesmo contrato de `useMinhasDisciplinas`.
 */
export function useCalendarioAcademico() {
  const semestres = useQuery({
    queryKey: queryKeys.calendarioAcademico,
    queryFn: calendarioAcademicoService.listarSemestres,
  });
  const semestreId = semestres.data ? (pickSemestre(semestres.data)?.id ?? null) : null;

  const semestre = useQuery({
    queryKey: queryKeys.calendarioSemestre(semestreId ?? ""),
    queryFn: () => calendarioAcademicoService.buscarSemestre(semestreId as string),
    enabled: semestreId !== null,
  });

  const isOnline = useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () =>
    onlineManager.isOnline()
  );
  const hasData = semestre.data !== undefined;
  // Sem semestre cadastrado não há segunda consulta: o estado da lista vale.
  const noSemestre = semestres.isSuccess && semestreId === null;

  return {
    semestre: semestre.data ?? null,
    eventos: semestre.data?.eventos ?? [],
    isPending: semestres.isPending || (semestreId !== null && semestre.isPending),
    isError: !hasData && !noSemestre && (semestres.isError || semestre.isError),
    error: semestres.error ?? semestre.error,
    isEmpty: noSemestre,
    isOffline:
      hasData &&
      (!isOnline || semestre.fetchStatus === "paused" || semestre.isError || semestres.isError),
    lastUpdated: hasData && semestre.dataUpdatedAt ? new Date(semestre.dataUpdatedAt) : null,
    refetch: async () => {
      await semestres.refetch();
      if (semestreId !== null) {
        await semestre.refetch();
      }
    },
  };
}
