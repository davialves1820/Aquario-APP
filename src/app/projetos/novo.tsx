import { router } from "expo-router";

import { ProjetoForm } from "@/components/projetos/projeto-form";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useCriarProjeto } from "@/hooks/use-gestao-projetos";
import { useEntidadesGerenciaveis } from "@/hooks/use-vagas";
import { getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  POSTAR_COMO_USUARIO,
  PROJETO_VAZIO,
  gerarSlug,
  toNovoProjeto,
} from "@/lib/projetos/form-projeto";

export default function NovoProjetoScreen() {
  const { usuario } = useAuth();
  const { entidades, isPending } = useEntidadesGerenciaveis();
  const criar = useCriarProjeto();

  if (!usuario || isPending) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">Carregando...</ThemedText>
      </Screen>
    );
  }

  const opcoes = [
    { value: POSTAR_COMO_USUARIO, label: `Meu perfil (${usuario.nome})` },
    ...entidades.map(item => ({ value: item.id, label: item.nome })),
  ];

  return (
    <Screen edges={[]}>
      <ThemedText>
        Compartilhe um projeto com a comunidade do Centro de Informática. Ele aparece no catálogo
        assim que for publicado.
      </ThemedText>
      <ProjetoForm
        inicial={PROJETO_VAZIO}
        modo="criar"
        opcoesPostarComo={opcoes}
        enviando={criar.isPending}
        erroApi={
          criar.isError
            ? getErrorMessage(criar.error, "Não foi possível publicar o projeto.")
            : undefined
        }
        onSalvar={async form => {
          try {
            const projeto = await criar.mutateAsync(
              toNovoProjeto(form, usuario.id, gerarSlug(form.titulo))
            );
            router.replace({ pathname: "/projetos/[slug]", params: { slug: projeto.slug } });
            return true;
          } catch {
            return false;
          }
        }}
      />
    </Screen>
  );
}
