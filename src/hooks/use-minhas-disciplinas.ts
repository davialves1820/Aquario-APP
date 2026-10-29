import { onlineManager, useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { minhasDisciplinasService } from "@/lib/api/services/minhas-disciplinas";
import { queryKeys } from "@/lib/query/query-keys";

/**
 * Disciplinas do semestre ativo. `isOffline` indica que o que está na tela vem do cache
 * (sem rede ou última tentativa falhou), e `lastUpdated` é quando os dados foram sincronizados.
 * O estado da rede conta mesmo com o cache ainda fresco: nesse caso a busca nem é tentada.
 */
export function useMinhasDisciplinas() {
  const query = useQuery({
    queryKey: queryKeys.minhasDisciplinas,
    queryFn: minhasDisciplinasService.doSemestreAtivo,
  });
  const hasData = query.data !== undefined;
  const isOnline = useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () =>
    onlineManager.isOnline()
  );

  return {
    ...query,
    disciplinas: query.data?.disciplinas ?? [],
    isOffline: hasData && (!isOnline || query.fetchStatus === "paused" || query.isError),
    lastUpdated: hasData && query.dataUpdatedAt ? new Date(query.dataUpdatedAt) : null,
  };
}
