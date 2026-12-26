import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  perfilService,
  type EditarPerfilInput,
  type FotoSelecionada,
  type NovoVinculoInput,
} from "@/lib/api/services/perfil";
import { useAuth } from "@/lib/auth/auth-provider";
import { queryKeys } from "@/lib/query/query-keys";
import type { Usuario } from "@/types/usuario";

/** Troca e remoção da foto de perfil; a resposta do backend atualiza o usuário da sessão. */
export function useFotoPerfil() {
  const { atualizarUsuario } = useAuth();
  const trocar = useMutation({
    mutationFn: (foto: FotoSelecionada) => perfilService.enviarFoto(foto),
    onSuccess: (usuario: Usuario) => atualizarUsuario(usuario),
  });
  const remover = useMutation({
    mutationFn: () => perfilService.removerFoto(),
    onSuccess: (usuario: Usuario) => atualizarUsuario(usuario),
  });
  return { trocar, remover, isSaving: trocar.isPending || remover.isPending };
}

/** Edição de nome e curso; a resposta atualiza a sessão, e com ela a grade e o planejador. */
export function useEditarPerfil() {
  const { atualizarUsuario } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EditarPerfilInput) => perfilService.editar(input),
    onSuccess: (usuario: Usuario) => {
      atualizarUsuario(usuario);
      if (usuario.slug) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.usuarioPublico(usuario.slug) });
      }
    },
  });
}

export function useMeusVinculos() {
  return useQuery({ queryKey: queryKeys.meusVinculos, queryFn: perfilService.meusVinculos });
}

/** Adicionar, encerrar e remover vínculos; cada operação recarrega a lista. */
export function useEditarVinculos() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: queryKeys.meusVinculos });
  const adicionar = useMutation({
    mutationFn: (input: NovoVinculoInput) => perfilService.adicionarVinculo(input),
    onSuccess,
  });
  const encerrar = useMutation({
    mutationFn: ({ id, endedAt }: { id: string; endedAt: string }) =>
      perfilService.encerrarVinculo(id, endedAt),
    onSuccess,
  });
  const remover = useMutation({
    mutationFn: (id: string) => perfilService.removerVinculo(id),
    onSuccess,
  });
  return {
    adicionar,
    encerrar,
    remover,
    isSaving: adicionar.isPending || encerrar.isPending || remover.isPending,
  };
}

/** Perfil público e vínculos de outro usuário, a partir do slug. */
export function usePerfilPublico(slug: string) {
  const usuario = useQuery({
    queryKey: queryKeys.usuarioPublico(slug),
    queryFn: () => perfilService.porSlug(slug),
    enabled: slug.length > 0,
  });
  const id = usuario.data?.id;
  const vinculos = useQuery({
    queryKey: queryKeys.vinculosDoUsuario(id ?? ""),
    queryFn: () => perfilService.vinculosDoUsuario(id ?? ""),
    enabled: !!id,
  });
  return { usuario, vinculos };
}
