import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";

import { useEntidadesGerenciaveis } from "@/hooks/use-vagas";
import { projetosService } from "@/lib/api/services/projetos";
import { useAuth } from "@/lib/auth/auth-provider";
import { FotoInvalidaError, escolherFoto } from "@/lib/perfil/foto";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  podeEditarProjeto,
  type AutorPayload,
  type NovoProjetoPayload,
  type ProjetoCampos,
} from "@/lib/projetos/form-projeto";
import { queryKeys } from "@/lib/query/query-keys";
import type { Projeto } from "@/types/projeto";

/** A busca de pessoas da API só faz sentido a partir de 3 letras. */
export const BUSCA_USUARIOS_MIN = 3;

export function useBuscarUsuarios(termo: string) {
  const query = termo.trim();
  return useQuery({
    queryKey: queryKeys.buscaUsuarios(query),
    queryFn: () => projetosService.buscarUsuarios(query),
    enabled: query.length >= BUSCA_USUARIOS_MIN,
    staleTime: 60 * 1000,
  });
}

/** `true` se o usuário pode editar o projeto (mesma regra do `canManageProjeto` da API). */
export function usePodeEditarProjeto(projeto: Projeto | undefined) {
  const { usuario } = useAuth();
  const { entidades } = useEntidadesGerenciaveis();
  const admin = useMemo(() => new Set(entidades.map(item => item.id)), [entidades]);
  return !!projeto && podeEditarProjeto(usuario ?? null, projeto.autores, admin);
}

function useInvalidarProjetos() {
  const queryClient = useQueryClient();
  // Catálogo, detalhe e a lista de projetos de cada entidade autora.
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["projetos"] }),
      queryClient.invalidateQueries({ queryKey: ["entidades"] }),
    ]);
}

export function useCriarProjeto() {
  const invalidar = useInvalidarProjetos();
  return useMutation({
    mutationFn: (payload: NovoProjetoPayload) => projetosService.criar(payload),
    onSuccess: () => invalidar(),
  });
}

export type EdicaoProjeto = {
  slug: string;
  campos: ProjetoCampos;
  /** Só quando a lista mudou: a API troca os autores numa rota própria. */
  autores?: AutorPayload[];
};

export function useEditarProjeto() {
  const invalidar = useInvalidarProjetos();
  return useMutation({
    mutationFn: async ({ slug, campos, autores }: EdicaoProjeto) => {
      const projeto = await projetosService.atualizar(slug, campos);
      if (autores) {
        await projetosService.atualizarAutores(slug, autores);
      }
      return projeto;
    },
    // Mesmo se os autores falharem, os campos já foram salvos: atualiza o que está na tela.
    onSettled: () => invalidar(),
  });
}

/**
 * Capa do projeto: escolhe (corte 16:9), envia e troca. Capas enviadas nesta tela e não
 * salvas são apagadas ao trocar de novo ou ao sair sem salvar, como no site.
 */
export function useCapaProjeto(inicial: string | null) {
  const [url, setUrl] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const daSessao = useRef<string[]>([]);

  const descartar = (alvo: string) => {
    daSessao.current = daSessao.current.filter(item => item !== alvo);
    void projetosService.removerCapa(alvo).catch(() => undefined);
  };

  useEffect(
    () => () => {
      for (const alvo of daSessao.current) {
        void projetosService.removerCapa(alvo).catch(() => undefined);
      }
    },
    []
  );

  async function escolher() {
    setErro(undefined);
    try {
      const imagem = await escolherFoto({ aspecto: [16, 9], nomePadrao: "capa-projeto" });
      if (!imagem) {
        return;
      }
      setEnviando(true);
      const nova = await projetosService.enviarCapa(imagem);
      daSessao.current = [...daSessao.current, nova];
      // Só apaga a anterior depois que a nova subiu (e só se for desta sessão).
      if (url && daSessao.current.includes(url)) {
        descartar(url);
      }
      setUrl(nova);
    } catch (error) {
      setErro(
        error instanceof FotoInvalidaError
          ? error.message
          : getErrorMessage(error, "Não foi possível enviar a capa.")
      );
    } finally {
      setEnviando(false);
    }
  }

  function remover() {
    if (url && daSessao.current.includes(url)) {
      descartar(url);
    }
    setUrl(null);
  }

  /** Chame depois de salvar: a capa atual passa a ser do projeto e não é mais apagada. */
  function confirmar() {
    daSessao.current = daSessao.current.filter(item => item !== url);
    for (const alvo of daSessao.current) {
      descartar(alvo);
    }
  }

  return { url, enviando, erro, escolher, remover, confirmar };
}
