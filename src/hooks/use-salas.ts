import { skipToken, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { saciService } from "@/lib/api/services/saci";
import { useAuth } from "@/lib/auth/auth-provider";
import { queryKeys } from "@/lib/query/query-keys";
import { buildSalas } from "@/lib/schedule/salas";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";
import type { Usuario } from "@/types/usuario";

/**
 * Oferta publicada no SACI para o centro do usuário (turmas com horário, docente e sala).
 * Sem rede o `usuario` não é carregado, então o centro vem do último perfil guardado no disco.
 */
export function useOfertaSaci(enabled = true) {
  const { usuario } = useAuth();
  const { data: perfil } = useQuery<Usuario>({ queryKey: queryKeys.perfil, queryFn: skipToken });
  const sigla = (usuario ?? perfil)?.centro.sigla;
  const query = useQuery({
    queryKey: queryKeys.saciAlocacao(sigla ?? ""),
    queryFn: () => saciService.getAlocacao(sigla ?? ""),
    enabled: !!sigla && enabled,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  return { ...query, sigla };
}

/**
 * Sala de cada disciplina (por id de `DisciplinaSemestre`), a partir da oferta do SACI.
 * Se o SACI estiver fora do ar e não houver cache, devolve `{}`: o horário continua útil sem a sala.
 */
export function useSalas(disciplinas: DisciplinaSemestre[]): Record<string, string> {
  const { data } = useOfertaSaci(disciplinas.length > 0);
  return useMemo(() => (data ? buildSalas(disciplinas, data.turmas) : {}), [data, disciplinas]);
}
