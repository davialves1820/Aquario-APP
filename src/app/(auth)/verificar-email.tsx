import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage } from "@/lib/api/api-error";
import { authService } from "@/lib/api/services/auth";

/** Exibida após o cadastro ou quando o login retorna EMAIL_NOT_VERIFIED. */
export default function VerificarEmailScreen() {
  const theme = useTheme();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleResend() {
    if (!email) {
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      const { message } = await authService.resendVerification(email);
      setSuccess(message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <MaterialIcons
        name="mark-email-unread"
        size={64}
        color={theme.primary}
        style={styles.icon}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <ThemedText>
        Enviamos um link de confirmação para{" "}
        <ThemedText type="smallBold">{email ?? "seu e-mail"}</ThemedText>. Abra o link para ativar
        sua conta e depois volte aqui para entrar.
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Não encontrou? Confira a caixa de spam ou reenvie o e-mail.
      </ThemedText>
      <FormMessage type="error" message={error} />
      <FormMessage type="success" message={success} />
      {email ? (
        <Button
          title="Reenviar e-mail"
          variant="secondary"
          onPress={handleResend}
          loading={submitting}
        />
      ) : null}
      <Button title="Ir para o login" onPress={() => router.dismissTo("/login")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { alignSelf: "center" },
});
