import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { projetosService } from "@/lib/api/services/projetos";
import {
  ordemPorValor,
  tipoDoFiltro,
  type FiltroProjetos,
  type OrdemProjetos,
} from "@/lib/projetos/catalogo";
import { queryKeys } from "@/lib/query/query-keys";

const POR_PAGINA = 20;

/** Catálogo de projetos com busca no servidor (com debounce), filtro, ordem e paginação infinita. */
export function useCatalogoProjetos(
  busca: string,
  filtro: FiltroProjetos | null,
  ordem: OrdemProjetos
) {
  const termo = useDebouncedValue(busca.trim(), 300);
  const query = useInfiniteQuery({
    queryKey: queryKeys.projetosCatalogo({ busca: termo, filtro, ordem }),
    queryFn: ({ pageParam }) => {
      const { orderBy, order } = ordemPorValor(ordem);
      return projetosService.catalogo({
        page: pageParam,
        limit: POR_PAGINA,
        orderBy,
        order,
        search: termo || undefined,
        tipoEntidade: tipoDoFiltro(filtro),
      });
    },
    initialPageParam: 1,
    getNextPageParam: last =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });

  const projetos = useMemo(
    () => query.data?.pages.flatMap(page => page.projetos) ?? [],
    [query.data]
  );
  return { ...query, projetos, total: query.data?.pages[0]?.pagination.total ?? 0 };
}
