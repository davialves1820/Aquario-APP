import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { useEntidades } from "@/hooks/use-entidades";
import { useMeusVinculos } from "@/hooks/use-perfil";
import { vagasService } from "@/lib/api/services/vagas";
import { useAuth } from "@/lib/auth/auth-provider";
import { queryKeys } from "@/lib/query/query-keys";
import { entidadesGerenciaveis, type NovaVagaPayload } from "@/lib/vagas/nova-vaga";

export function useVagas() {
  return useQuery({ queryKey: queryKeys.vagas, queryFn: vagasService.list });
}

export function useVaga(id: string) {
  return useQuery({
    queryKey: queryKeys.vaga(id),
    queryFn: () => vagasService.byId(id),
    enabled: !!id,
  });
}

/**
 * Entidades pelas quais o usuário pode publicar e excluir vagas (vínculo atual de ADMIN, ou
 * todas para o administrador da plataforma). Os botões só aparecem quando a lista não é vazia.
 */
export function useEntidadesGerenciaveis() {
  const { usuario } = useAuth();
  const vinculos = useMeusVinculos();
  const entidades = useEntidades();
  const masterAdmin = usuario?.papelPlataforma === "MASTER_ADMIN";
  const lista = useMemo(
    () => entidadesGerenciaveis(usuario ?? null, vinculos.data ?? [], entidades.data ?? []),
    [usuario, vinculos.data, entidades.data]
  );
  return {
    entidades: lista,
    podeGerenciar: (entidadeId: string) => lista.some(item => item.id === entidadeId),
    isPending: vinculos.isPending || (masterAdmin && entidades.isPending),
  };
}

export function useCriarVaga() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NovaVagaPayload) => vagasService.criar(payload),
    // A resposta pode vir sem as relações (entidade, publicador): o detalhe busca de novo.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.vagas, exact: true }),
  });
}

export function useExcluirVaga() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => vagasService.excluir(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.vaga(id), exact: true });
      return queryClient.invalidateQueries({ queryKey: queryKeys.vagas, exact: true });
    },
  });
}
