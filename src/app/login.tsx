import { Image } from "expo-image";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet } from "react-native";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { isApiError } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !senha) {
      setError("Informe e-mail e senha.");
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      await signIn(email.trim().toLowerCase(), senha);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Não foi possível entrar. Tente novamente.");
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
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="voce@academico.ufpb.br"
        />
        <TextField
          label="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={handleSubmit}
        />

        {error ? (
          <ThemedText themeColor="danger" accessibilityLiveRegion="polite">
            {error}
          </ThemedText>
        ) : null}

        <Button title="Entrar" onPress={handleSubmit} loading={submitting} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", gap: Spacing.three },
  logo: { width: 96, height: 96, alignSelf: "center" },
});
