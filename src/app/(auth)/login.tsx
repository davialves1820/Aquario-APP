import { Image } from "expo-image";
import { Link, router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { ErrorCode, getErrorMessage, isApiError } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import { loginSchema, validate, type FieldErrors } from "@/lib/validation/auth-schemas";

type LoginForm = { email: string; senha: string };

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [form, setForm] = useState<LoginForm>({ email: "", senha: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<LoginForm>>({});
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof LoginForm, value: string) {
    setForm(current => ({ ...current, [field]: value }));
    setFieldErrors(current => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit() {
    const result = validate(loginSchema, form);
    if (result.errors) {
      setFieldErrors(result.errors);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      await signIn(result.data.email, result.data.senha);
    } catch (err) {
      if (isApiError(err) && err.code === ErrorCode.EMAIL_NOT_VERIFIED) {
        router.push({ pathname: "/verificar-email", params: { email: result.data.email } });
        return;
      }
      setError(getErrorMessage(err, "Não foi possível entrar. Tente novamente."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen contentContainerStyle={styles.content}>
        <Image
          source={require("@/assets/images/splash-icon.png")}
          style={styles.logo}
          accessibilityIgnoresInvertColors
          accessible={false}
        />
        <ThemedText type="title">Aquário</ThemedText>
        <ThemedText themeColor="textSecondary">
          Entre com sua conta do Aquário (e-mail institucional).
        </ThemedText>

        <TextField
          label="E-mail"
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
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={handleSubmit}
        />

        <Link href="/esqueci-senha" asChild>
          <Button title="Esqueci minha senha" variant="ghost" style={styles.forgot} />
        </Link>

        <FormMessage type="error" message={error} />

        <Button title="Entrar" onPress={handleSubmit} loading={submitting} />

        <View style={styles.signup}>
          <ThemedText themeColor="textSecondary">Ainda não tem conta?</ThemedText>
          <Link href="/cadastro" asChild>
            <Button title="Criar conta" variant="secondary" />
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", gap: Spacing.three },
  logo: { width: 96, height: 96, alignSelf: "center" },
  forgot: { alignSelf: "flex-end", paddingHorizontal: 0 },
  signup: { gap: Spacing.two, marginTop: Spacing.two },
});
