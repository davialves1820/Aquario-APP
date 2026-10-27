import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { getErrorMessage } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";
import { emailOnlySchema, validate } from "@/lib/validation/auth-schemas";

export default function EsqueciSenhaScreen() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const result = validate(emailOnlySchema, { email });
    if (result.errors) {
      setFieldError(result.errors.email);
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      const { message } = await authService.forgotPassword(result.data.email);
      setSuccess(message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <ThemedText themeColor="textSecondary">
        Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.
      </ThemedText>
      <TextField
        label="E-mail"
        value={email}
        onChangeText={value => {
          setEmail(value);
          setFieldError(undefined);
        }}
        error={fieldError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="voce@academico.ufpb.br"
        onSubmitEditing={handleSubmit}
      />
      <FormMessage type="error" message={error} />
      <FormMessage type="success" message={success} />
      <Button
        title={success ? "Reenviar link" : "Enviar link"}
        onPress={handleSubmit}
        loading={submitting}
      />
    </Screen>
  );
}
