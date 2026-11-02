import { useQuery } from "@tanstack/react-query";

import { vagasService } from "@/lib/api/services/vagas";
import { queryKeys } from "@/lib/query/query-keys";

export function useVagas() {
  return useQuery({ queryKey: queryKeys.vagas, queryFn: vagasService.list });
}

export function useVaga(id: string) {
  return useQuery({
    queryKey: queryKeys.vaga(id),
    queryFn: () => vagasService.byId(id),
    enabled: !!id,
  });
}
