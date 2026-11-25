import { useQuery } from "@tanstack/react-query";

import { sigaaService } from "@/lib/api/services/sigaa";
import { queryKeys } from "@/lib/query/query-keys";

/**
 * Dados acadêmicos importados do SIGAA. A chave fica fora das raízes persistidas: notas e
 * matrícula não vão para o disco (o AsyncStorage não é criptografado).
 */
export function useDadosAcademicos() {
  const query = useQuery({
    queryKey: queryKeys.sigaaDados,
    queryFn: sigaaService.dadosAcademicos,
    staleTime: 5 * 60 * 1000,
  });
  const conectado = query.data?.connection?.status === "CONNECTED";
  return { ...query, conectado, snapshot: query.data?.snapshot ?? null };
}
