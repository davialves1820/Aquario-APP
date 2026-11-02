import { keepPreviousData, onlineManager, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { REMOTE_MIN_LENGTH, searchService } from "@/lib/api/services/search";
import { buildSections } from "@/lib/busca/busca";
import { addRecente, loadRecentes, saveRecentes } from "@/lib/busca/recentes";
import { queryKeys } from "@/lib/query/query-keys";

const DEBOUNCE_MS = 300;

/**
 * Busca global: guias e salas no aparelho a cada tecla; API com debounce, cancelando a requisição
 * anterior e mantendo os últimos resultados na tela enquanto a nova chega.
 */
export function useBusca(texto: string) {
  const termo = texto.trim();
  const debounced = useDebouncedValue(termo, DEBOUNCE_MS);
  const remotaAtiva = debounced.length >= REMOTE_MIN_LENGTH && termo.length >= REMOTE_MIN_LENGTH;
  const isOnline = useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () =>
    onlineManager.isOnline()
  );

  const remota = useQuery({
    queryKey: queryKeys.search(debounced),
    queryFn: ({ signal }) => searchService.search(debounced, signal),
    enabled: remotaAtiva,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    retry: false,
  });

  const response = remotaAtiva ? remota.data : undefined;
  const sections = useMemo(() => buildSections(termo, response), [termo, response]);

  return {
    sections,
    /** Esperando o debounce ou a API para este termo. */
    carregando: termo.length >= REMOTE_MIN_LENGTH && (termo !== debounced || remota.isFetching),
    /** Sem rede ou a API falhou: só guias e salas aparecem. */
    soLocal: termo.length >= REMOTE_MIN_LENGTH && (!isOnline || remota.isError),
  };
}

export function useBuscasRecentes() {
  const [recentes, setRecentes] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;
    void loadRecentes().then(lista => ativo && setRecentes(lista));
    return () => {
      ativo = false;
    };
  }, []);

  const adicionar = useCallback((termo: string) => {
    setRecentes(atual => {
      const proxima = addRecente(atual, termo);
      void saveRecentes(proxima);
      return proxima;
    });
  }, []);
  const limpar = useCallback(() => {
    setRecentes([]);
    void saveRecentes([]);
  }, []);

  return { recentes, adicionar, limpar };
}
