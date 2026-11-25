import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";

import { PERSIST_MAX_AGE } from "@/lib/query/query-client";

const PERSISTED_ROOTS = new Set(["usuarios", "saci", "calendario-academico", "curriculos"]);

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "aquario.query-cache.v1",
  throttleTime: 1000,
});

/**
 * Vão para o disco os dados do próprio usuário (`usuarios/me/...`), a oferta de salas do SACI
 * (`saci`, pública, necessária para exibir a sala offline) e o calendário acadêmico
 * (`calendario-academico`, público, para abrir sem internet) e a grade curricular (`curriculos`,
 * pública). O AsyncStorage não é criptografado: o snapshot completo do SIGAA (notas, CRA) usa a
 * raiz `sigaa` e fica só em memória. O resto (centros, busca) é barato de buscar de novo.
 */
export const persistOptions: PersistQueryClientProviderProps["persistOptions"] = {
  persister,
  maxAge: PERSIST_MAX_AGE,
  buster: "1",
  dehydrateOptions: {
    shouldDehydrateQuery: query =>
      query.state.status === "success" && PERSISTED_ROOTS.has(String(query.queryKey[0])),
  },
};
