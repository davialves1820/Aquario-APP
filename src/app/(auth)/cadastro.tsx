import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { PRIVACY_POLICY_URL } from "@/constants/app";
import { useCentros, useCursos } from "@/hooks/use-academico";
import { ErrorCode, getErrorMessage, isApiError } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { useAuth } from "@/lib/auth/auth-provider";
import { registerSchema, validate, type FieldErrors } from "@/lib/validation/auth-schemas";

type CadastroForm = {
  nome: string;
  email: string;
  senha: string;
  confirmarSenha: string;
  centroId: string;
  cursoId: string;
};

const EMPTY_FORM: CadastroForm = {
  nome: "",
  email: "",
  senha: "",
  confirmarSenha: "",
  centroId: "",
  cursoId: "",
};

export default function CadastroScreen() {
  const { signIn } = useAuth();
  const [form, setForm] = useState<CadastroForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<CadastroForm>>({});
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const centros = useCentros();
  const cursos = useCursos(form.centroId || undefined);

  const centroOptions = useMemo(
    () =>
      (centros.data ?? []).map(centro => ({
        value: centro.id,
        label: `${centro.sigla} — ${centro.nome}`,
      })),
    [centros.data]
  );
  const cursoOptions = useMemo(
    () => (cursos.data ?? []).map(curso => ({ value: curso.id, label: curso.nome })),
    [cursos.data]
  );

  function update(field: keyof CadastroForm, value: string) {
    setForm(current => ({
      ...current,
      [field]: value,
      // Trocar de centro invalida o curso escolhido.
      ...(field === "centroId" && value !== current.centroId ? { cursoId: "" } : {}),
    }));
    setFieldErrors(current => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit() {
    const result = validate(registerSchema, form);
    if (result.errors) {
      setFieldErrors(result.errors);
      return;
    }
    const { confirmarSenha: _confirmarSenha, ...data } = result.data;
    setError(undefined);
    setSubmitting(true);
    try {
      const response = await authService.register(data);
      if (response.verificado) {
        await signIn(data.email, data.senha);
      } else {
        router.replace({ pathname: "/verificar-email", params: { email: data.email } });
      }
    } catch (err) {
      if (isApiError(err) && err.code === ErrorCode.EMAIL_ALREADY_EXISTS) {
        setFieldErrors({ email: err.message });
      } else {
        setError(getErrorMessage(err, "Não foi possível criar sua conta. Tente novamente."));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen>
        <ThemedText themeColor="textSecondary">
          Use seu e-mail institucional da UFPB. A mesma conta funciona no site aquarioufpb.com.
        </ThemedText>

        <TextField
          label="Nome completo"
          value={form.nome}
          onChangeText={value => update("nome", value)}
          error={fieldErrors.nome}
          autoComplete="name"
          textContentType="name"
        />
        <TextField
          label="E-mail institucional"
          value={form.email}
          onChangeText={value => update("email", value)}
          error={fieldErrors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="voce@academico.ufpb.br"
        />
        <TextField
          label="Senha"
          value={form.senha}
          onChangeText={value => update("senha", value)}
          error={fieldErrors.senha}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          placeholder="Mínimo de 8 caracteres"
        />
        <TextField
          label="Confirmar senha"
          value={form.confirmarSenha}
          onChangeText={value => update("confirmarSenha", value)}
          error={fieldErrors.confirmarSenha}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />

        <SelectField
          label="Centro"
          value={form.centroId}
          options={centroOptions}
          onChange={value => update("centroId", value)}
          error={
            fieldErrors.centroId ??
            (centros.isError ? "Não foi possível carregar os centros." : undefined)
          }
          placeholder={centros.isLoading ? "Carregando..." : "Selecione seu centro"}
          disabled={centros.isLoading}
        />
        <SelectField
          label="Curso"
          value={form.cursoId}
          options={cursoOptions}
          onChange={value => update("cursoId", value)}
          error={fieldErrors.cursoId}
          placeholder={
            !form.centroId
              ? "Selecione o centro primeiro"
              : cursos.isLoading
                ? "Carregando..."
                : "Selecione seu curso"
          }
          disabled={!form.centroId || cursos.isLoading}
        />

        <FormMessage type="error" message={error} />

        <Button title="Criar conta" onPress={handleSubmit} loading={submitting} />

        <ThemedText type="small" themeColor="textSecondary">
          Ao criar a conta, você concorda com a{" "}
          <ThemedText
            type="small"
            themeColor="accent"
            accessibilityRole="link"
            style={styles.link}
            onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
          >
            Política de privacidade
          </ThemedText>
          .
        </ThemedText>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { textDecorationLine: "underline" },
});
