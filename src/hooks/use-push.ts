import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api-error";
import { pushService } from "@/lib/api/services/push";
import {
  SEM_NOTIFICACOES,
  getTokenSalvo,
  obterTokenPush,
  plataformaAtual,
  salvarToken,
} from "@/lib/notifications/push";
import { queryKeys } from "@/lib/query/query-keys";
import type { PushDispositivo, PushPreferencias } from "@/types/push";

/** Mensagem para o usuário quando não dá para ativar o push. */
export class PushIndisponivelError extends Error {}

/** Preferências deste aparelho nesta conta (tudo desligado se ele não estiver registrado). */
export function usePushPreferencias() {
  return useQuery({
    queryKey: queryKeys.pushPreferencias,
    queryFn: async (): Promise<PushDispositivo> => {
      const token = await getTokenSalvo();
      if (!token) {
        return { registrado: false, preferencias: SEM_NOTIFICACOES };
      }
      const dispositivo = await pushService.get(token);
      if (!dispositivo.registrado) {
        // O aparelho saiu desta conta (outra pessoa entrou nele, ou o token expirou).
        await salvarToken(null);
      }
      return dispositivo;
    },
  });
}

/**
 * Salva as preferências: com alguma categoria ligada, pede a permissão e registra o aparelho;
 * com todas desligadas, remove o aparelho da conta (nada é enviado sem consentimento).
 */
export function useSalvarPushPreferencias() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (preferencias: PushPreferencias): Promise<PushDispositivo> => {
      const algumaLigada = Object.values(preferencias).some(Boolean);
      if (!algumaLigada) {
        const token = await getTokenSalvo();
        if (token) {
          await pushService.remove(token);
          await salvarToken(null);
        }
        return { registrado: false, preferencias: SEM_NOTIFICACOES };
      }
      const resultado = await obterTokenPush();
      if (!resultado.ok) {
        throw new PushIndisponivelError(
          resultado.motivo === "sem-permissao"
            ? "Permita as notificações do Aquário nas configurações do celular para ativar."
            : "As notificações push ainda não estão disponíveis nesta versão do app."
        );
      }
      const dispositivo = await pushService.register({
        token: resultado.token,
        plataforma: plataformaAtual(),
        preferencias,
      });
      await salvarToken(resultado.token);
      return dispositivo;
    },
    onSuccess: dispositivo => queryClient.setQueryData(queryKeys.pushPreferencias, dispositivo),
  });
}

export function mensagemDeErroPush(error: unknown): string {
  if (error instanceof PushIndisponivelError) {
    return error.message;
  }
  if (error instanceof ApiError && error.status === 0) {
    return "Sem conexão. Tente de novo quando estiver online.";
  }
  return "Não foi possível salvar as notificações. Tente novamente.";
}
