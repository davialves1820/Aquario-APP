import { useQuery } from "@tanstack/react-query";

import { entidadesService } from "@/lib/api/services/entidades";
import { queryKeys } from "@/lib/query/query-keys";

export function useEntidades() {
  return useQuery({ queryKey: queryKeys.entidades, queryFn: entidadesService.list });
}

export function useEntidade(slug: string) {
  return useQuery({
    queryKey: queryKeys.entidade(slug),
    queryFn: () => entidadesService.bySlug(slug),
    enabled: !!slug,
  });
}

export function useProjetosDaEntidade(entidadeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.entidadeProjetos(entidadeId ?? ""),
    queryFn: () => entidadesService.projetos(entidadeId ?? ""),
    enabled: !!entidadeId,
  });
}

export function useProjeto(slug: string) {
  return useQuery({
    queryKey: queryKeys.projeto(slug),
    queryFn: () => entidadesService.projeto(slug),
    enabled: !!slug,
  });
}
