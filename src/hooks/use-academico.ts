import { useQuery } from "@tanstack/react-query";

import { academicoService } from "@/lib/api/services/academico";
import { queryKeys } from "@/lib/query/query-keys";

export function useCentros() {
  return useQuery({ queryKey: queryKeys.centros, queryFn: academicoService.centros });
}

/** Todos os cursos com grade, em ordem alfabética (seletor da grade curricular). */
export function useCursosComGrade() {
  return useQuery({
    queryKey: queryKeys.cursosComGrade,
    queryFn: () => academicoService.todosCursos(),
    select: cursos => [...cursos].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    staleTime: 30 * 60 * 1000,
  });
}

export function useCursos(centroId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cursos(centroId ?? ""),
    queryFn: () => academicoService.cursos(centroId ?? ""),
    enabled: !!centroId,
  });
}
