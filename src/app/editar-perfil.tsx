import { router } from "expo-router";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { SUPPORT_EMAIL } from "@/constants/app";
import { useCentros, useCursos } from "@/hooks/use-academico";
import { useEditarPerfil } from "@/hooks/use-perfil";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import { editarPerfilSchema, validate, type FieldErrors } from "@/lib/validation/auth-schemas";
import type { Usuario } from "@/types/usuario";

type PerfilForm = { nome: string; centroId: string; cursoId: string };

function mensagemDeErro(error: unknown): string {
  // Site ainda sem `PATCH /usuarios/me`: a rota existe só para exclusão e responde 405.
  if (isApiError(error) && error.status === 405) {
    return `A edição pelo app ainda não está no ar. Enquanto isso, peça a correção em ${SUPPORT_EMAIL}.`;
  }
  return getErrorMessage(error, "Não foi possível salvar o perfil.");
}

function FormularioPerfil({ usuario }: { usuario: Usuario }) {
  const editar = useEditarPerfil();
  const [form, setForm] = useState<PerfilForm>({
    nome: usuario.nome,
    centroId: usuario.centro.id,
    cursoId: usuario.curso.id,
  });
  const [erros, setErros] = useState<FieldErrors<PerfilForm>>({});
  const centros = useCentros();
  const cursos = useCursos(form.centroId || undefined);

  // Enquanto as listas carregam, os campos já mostram o centro e o curso atuais.
  const opcoesCentro = useMemo(
    () =>
      (centros.data ?? [usuario.centro]).map(centro => ({
        value: centro.id,
        label: `${centro.sigla} — ${centro.nome}`,
      })),
    [centros.data, usuario.centro]
  );
  const opcoesCurso = useMemo(
    () =>
      (cursos.data ?? (form.centroId === usuario.centro.id ? [usuario.curso] : [])).map(curso => ({
        value: curso.id,
        label: curso.nome,
      })),
    [cursos.data, form.centroId, usuario.centro.id, usuario.curso]
  );

  const nome = form.nome.trim();
  const mudouNome = nome !== usuario.nome;
  const mudouCurso = form.cursoId !== usuario.curso.id;

  function atualizar(campo: keyof PerfilForm, valor: string) {
    setForm(atual => ({
      ...atual,
      [campo]: valor,
      // Trocar de centro invalida o curso escolhido.
      ...(campo === "centroId" && valor !== atual.centroId ? { cursoId: "" } : {}),
    }));
    setErros(atual => ({ ...atual, [campo]: undefined }));
    editar.reset();
  }

  function salvar() {
    const resultado = validate(editarPerfilSchema, form);
    if (resultado.errors) {
      setErros(resultado.errors);
      return;
    }
    editar.mutate(
      {
        ...(mudouNome && { nome: resultado.data.nome }),
        ...(mudouCurso && { cursoId: resultado.data.cursoId }),
      },
      { onSuccess: () => router.back() }
    );
  }

  return (
    <Screen edges={[]}>
      <TextField
        label="Nome"
        value={form.nome}
        onChangeText={valor => atualizar("nome", valor)}
        error={erros.nome}
        autoComplete="name"
        textContentType="name"
      />
      <SelectField
        label="Centro"
        value={form.centroId}
        options={opcoesCentro}
        onChange={valor => atualizar("centroId", valor)}
        error={
          erros.centroId ?? (centros.isError ? "Não foi possível carregar os centros." : undefined)
        }
        placeholder="Selecione seu centro"
      />
      <SelectField
        label="Curso"
        value={form.cursoId}
        options={opcoesCurso}
        onChange={valor => atualizar("cursoId", valor)}
        error={
          erros.cursoId ?? (cursos.isError ? "Não foi possível carregar os cursos." : undefined)
        }
        placeholder={
          !form.centroId
            ? "Selecione o centro primeiro"
            : cursos.isLoading
              ? "Carregando..."
              : "Selecione seu curso"
        }
        disabled={!form.centroId || cursos.isLoading}
      />
      {mudouCurso ? (
        <ThemedText type="small" themeColor="textSecondary">
          Ao trocar de curso, a grade curricular e o planejador passam a usar o novo curso. As
          disciplinas que você já marcou são mantidas.
        </ThemedText>
      ) : null}
      <FormMessage
        type="error"
        message={editar.isError ? mensagemDeErro(editar.error) : undefined}
      />
      <Button
        title="Salvar"
        loading={editar.isPending}
        disabled={!mudouNome && !mudouCurso}
        onPress={salvar}
      />
    </Screen>
  );
}

export default function EditarPerfilScreen() {
  const { usuario } = useAuth();
  if (!usuario) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">
          Conecte-se à internet e abra o app de novo para editar seu perfil.
        </ThemedText>
      </Screen>
    );
  }
  return <FormularioPerfil usuario={usuario} />;
}
