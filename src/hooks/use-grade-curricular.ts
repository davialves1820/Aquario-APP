import {
  onlineManager,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";

import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { curriculoService, type MarcarDisciplinasInput } from "@/lib/api/services/curriculo";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  applyMarcacoes,
  buildStatusMap,
  indexByCodigo,
  normalizeCurriculoCodigo,
} from "@/lib/curriculo/status";
import { queryKeys } from "@/lib/query/query-keys";

const MARCAR_MUTATION_KEY = ["marcar-disciplina"] as const;

/**
 * Grade ativa do curso do usuário com o status de cada disciplina (manual + SIGAA).
 * Falhas em concluídas/SIGAA não bloqueiam a grade: as disciplinas aparecem como pendentes.
 * Marcações em andamento já aparecem no status (atualização otimista) e somem se a API recusar.
 */
export function useGradeCurricular() {
  const { usuario } = useAuth();
  const cursoId = usuario?.curso.id ?? "";

  const grade = useQuery({
    queryKey: queryKeys.gradeCurricular(cursoId),
    queryFn: () => curriculoService.grade(cursoId),
    enabled: !!cursoId,
  });
  const concluidas = useQuery({
    queryKey: queryKeys.disciplinasConcluidas,
    queryFn: curriculoService.concluidas,
  });
  const sigaa = useQuery({ queryKey: queryKeys.sigaaCurriculo, queryFn: curriculoService.sigaa });
  const { disciplinas: cursando } = useMinhasDisciplinas();
  const pendentes = useMutationState({
    filters: { mutationKey: MARCAR_MUTATION_KEY, status: "pending" },
    select: mutation => mutation.state.variables as MarcarDisciplinasInput | undefined,
  });
  const isOnline = useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () =>
    onlineManager.isOnline()
  );

  const disciplinas = grade.data?.disciplinas;
  const statusMap = useMemo(() => {
    const manual = applyMarcacoes(
      concluidas.data?.disciplinaIds ?? [],
      cursando.map(item => item.disciplinaId),
      pendentes.filter(item => item !== undefined)
    );
    return buildStatusMap(
      disciplinas ?? [],
      manual.concluidaIds,
      manual.cursandoIds,
      sigaa.data ?? null
    );
  }, [disciplinas, concluidas.data, cursando, pendentes, sigaa.data]);
  const byCodigo = useMemo(() => indexByCodigo(disciplinas ?? []), [disciplinas]);

  const hasData = grade.data !== undefined;
  const curriculoSigaa =
    sigaa.data && grade.data
      ? normalizeCurriculoCodigo(sigaa.data.codigo) !==
        normalizeCurriculoCodigo(grade.data.curriculoCodigo)
        ? sigaa.data.codigo
        : null
      : null;

  return {
    grade: grade.data,
    statusMap,
    byCodigo,
    /** Código do currículo do SIGAA quando ele difere do currículo desta grade. */
    curriculoSigaaDivergente: curriculoSigaa,
    isPending: grade.isPending,
    isError: grade.isError,
    error: grade.error,
    refetch: grade.refetch,
    isOffline: hasData && (!isOnline || grade.fetchStatus === "paused" || grade.isError),
    lastUpdated: hasData && grade.dataUpdatedAt ? new Date(grade.dataUpdatedAt) : null,
  };
}

export function useMarcarDisciplina() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: MARCAR_MUTATION_KEY,
    mutationFn: (input: MarcarDisciplinasInput) => curriculoService.marcar(input),
    // Aguardar o refetch mantém a marcação otimista na tela até os dados novos chegarem.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.disciplinasConcluidas }),
        queryClient.invalidateQueries({ queryKey: queryKeys.minhasDisciplinas }),
      ]),
  });
}
