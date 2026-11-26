import { router, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";

import { ProjetoForm } from "@/components/projetos/projeto-form";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useProjeto } from "@/hooks/use-entidades";
import { useEditarProjeto, usePodeEditarProjeto } from "@/hooks/use-gestao-projetos";
import { useEntidadesGerenciaveis } from "@/hooks/use-vagas";
import { getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  POSTAR_COMO_USUARIO,
  autoresDoProjeto,
  formDoProjeto,
  mesmosAutores,
  montarAutores,
  toCampos,
} from "@/lib/projetos/form-projeto";

export default function EditarProjetoScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const { usuario } = useAuth();
  const { data: projeto, isPending } = useProjeto(slug);
  const { entidades, isPending: carregandoEntidades } = useEntidadesGerenciaveis();
  const podeEditar = usePodeEditarProjeto(projeto);
  const editar = useEditarProjeto();
  const inicial = useMemo(() => (projeto ? formDoProjeto(projeto) : null), [projeto]);

  if (isPending || carregandoEntidades || !usuario) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">Carregando...</ThemedText>
      </Screen>
    );
  }

  if (!projeto || !inicial || !podeEditar) {
    return (
      <Screen edges={[]}>
        <ThemedText>
          Só autores do projeto e administradores da entidade principal podem editá-lo.
        </ThemedText>
        <Button title="Voltar" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const principal = projeto.autores.find(autor => autor.autorPrincipal) ?? projeto.autores[0];
  // "Perfil pessoal" no projeto de outra pessoa é o perfil de quem já é a autora principal.
  const pessoaPrincipal = principal?.usuario ?? null;
  const usuarioPrincipalId = pessoaPrincipal?.id ?? usuario.id;
  const opcoes = [
    {
      value: POSTAR_COMO_USUARIO,
      label:
        usuarioPrincipalId === usuario.id
          ? `Meu perfil (${usuario.nome})`
          : `Perfil de ${pessoaPrincipal?.nome ?? ""}`,
    },
    ...entidades.map(item => ({ value: item.id, label: item.nome })),
  ];
  const entidadePrincipal = principal?.entidade;
  if (entidadePrincipal && !opcoes.some(item => item.value === entidadePrincipal.id)) {
    opcoes.push({ value: entidadePrincipal.id, label: entidadePrincipal.nome });
  }

  return (
    <Screen edges={[]}>
      <ProjetoForm
        inicial={inicial}
        modo="editar"
        opcoesPostarComo={opcoes}
        enviando={editar.isPending}
        erroApi={
          editar.isError
            ? getErrorMessage(editar.error, "Não foi possível salvar o projeto.")
            : undefined
        }
        onSalvar={async form => {
          const autores = montarAutores(form.postarComo, usuarioPrincipalId, form.coAutores);
          try {
            await editar.mutateAsync({
              slug: projeto.slug,
              campos: toCampos(form),
              autores: mesmosAutores(autores, autoresDoProjeto(projeto.autores))
                ? undefined
                : autores,
            });
            router.back();
            return true;
          } catch {
            return false;
          }
        }}
      />
    </Screen>
  );
}
