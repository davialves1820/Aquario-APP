import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { minhasDisciplinasService, toSalvarInput } from "@/lib/api/services/minhas-disciplinas";
import { queryKeys } from "@/lib/query/query-keys";
import type {
  DisciplinaSemestre,
  SalvarDisciplinaInput,
  SalvarDisciplinasResponse,
  SemestreDisciplinas,
} from "@/types/minhas-disciplinas";

/** Monta a nova lista completa a partir das disciplinas já salvas. */
type MontarLista = (atuais: DisciplinaSemestre[]) => SalvarDisciplinaInput[];

/**
 * Adiciona, troca de turma e remove disciplinas do semestre ativo. A API substitui a lista
 * inteira, então cada operação parte do que está no cache e regrava tudo; a resposta vira o
 * novo cache (inclusive offline, na próxima abertura). Se a lista ainda não carregou, ela é
 * buscada antes: gravar a partir de uma lista vazia apagaria as disciplinas da pessoa.
 */
export function useEditarDisciplinas() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (montar: MontarLista) => {
      const salvas =
        queryClient.getQueryData<SemestreDisciplinas>(queryKeys.minhasDisciplinas) ??
        (await minhasDisciplinasService.doSemestreAtivo());
      return minhasDisciplinasService.salvarSemestreAtivo(montar(salvas.disciplinas));
    },
    onSuccess: ({ semestreLetivoId, disciplinas }) => {
      queryClient.setQueryData<SemestreDisciplinas>(queryKeys.minhasDisciplinas, {
        semestreLetivoId,
        disciplinas,
      });
    },
  });

  return {
    isSaving: mutation.isPending,
    /** Adiciona a disciplina; se ela já está na grade, troca a turma. */
    adicionar: (nova: SalvarDisciplinaInput): Promise<SalvarDisciplinasResponse> =>
      mutation.mutateAsync(atuais => [
        ...atuais
          .filter(disciplina => disciplina.disciplinaCodigo !== nova.codigoDisciplina)
          .map(toSalvarInput),
        nova,
      ]),
    /** Adiciona várias de uma vez (ex.: uma opção do planejador), trocando a turma das repetidas. */
    adicionarVarias: (novas: SalvarDisciplinaInput[]): Promise<SalvarDisciplinasResponse> => {
      const codigos = new Set(novas.map(nova => nova.codigoDisciplina));
      return mutation.mutateAsync(atuais => [
        ...atuais
          .filter(disciplina => !codigos.has(disciplina.disciplinaCodigo))
          .map(toSalvarInput),
        ...novas,
      ]);
    },
    remover: (id: string): Promise<SalvarDisciplinasResponse> =>
      mutation.mutateAsync(atuais =>
        atuais.filter(disciplina => disciplina.id !== id).map(toSalvarInput)
      ),
  };
}

/** Disciplinas cadastradas no Aquário que casam com o texto (a partir de 2 caracteres). */
export function useBuscaDisciplinas(texto: string) {
  const query = useDebouncedValue(texto.trim(), 300);
  return useQuery({
    queryKey: queryKeys.buscaDisciplinas(query),
    queryFn: () => minhasDisciplinasService.buscarDisciplinas(query),
    enabled: query.length >= 2,
    staleTime: 5 * 60 * 1000,
  });
}
