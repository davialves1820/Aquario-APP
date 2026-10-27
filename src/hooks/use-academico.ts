import { useQuery } from "@tanstack/react-query";

import { academicoService } from "@/lib/api/services/academico";
import { queryKeys } from "@/lib/query/query-keys";

export function useCentros() {
  return useQuery({ queryKey: queryKeys.centros, queryFn: academicoService.centros });
}

export function useCursos(centroId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cursos(centroId ?? ""),
    queryFn: () => academicoService.cursos(centroId ?? ""),
    enabled: !!centroId,
  });
}
