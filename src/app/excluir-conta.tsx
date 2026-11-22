import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { ACCOUNT_DELETION_URL, SUPPORT_EMAIL } from "@/constants/app";
import { Spacing } from "@/constants/theme";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";

/**
 * Exclusão de conta dentro do app (exigência da Google Play), via `DELETE /usuarios/me`.
 * Se a API recusar (403: administrador da plataforma ou servidor sem a rota ainda;
 * 404/405: rota inexistente), oferece a solicitação por e-mail como alternativa.
 */
export default function ExcluirContaScreen() {
  const { usuario, deleteAccount } = useAuth();
  const [error, setError] = useState<string>();
  const [unavailable, setUnavailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function performDelete() {
    setError(undefined);
    setSubmitting(true);
    try {
      await deleteAccount();
    } catch (err) {
      // 403: administrador da plataforma (ou servidor antigo, em que `/usuarios/me` cai na rota de
      // admin). 404/405: rota inexistente.
      if (isApiError(err) && [403, 404, 405].includes(err.status)) {
        setUnavailable(true);
      } else {
        setError(getErrorMessage(err, "Não foi possível excluir sua conta. Tente novamente."));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      "Excluir conta permanentemente?",
      "Essa ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: () => void performDelete() },
      ],
      { cancelable: true }
    );
  }

  function requestByEmail() {
    const subject = encodeURIComponent("Solicitação de exclusão de conta");
    const body = encodeURIComponent(
      `Olá! Quero excluir minha conta do Aquário.\n\nE-mail da conta: ${usuario?.email ?? ""}`
    );
    void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
  }

  return (
    <Screen>
      <ThemedText type="subtitle">Ao excluir sua conta:</ThemedText>
      <View style={styles.list}>
        <ThemedText>
          • Seu perfil, disciplinas, planejamentos, dados do SIGAA e preferências são apagados.
        </ThemedText>
        <ThemedText>• Você sai de todas as entidades das quais é membro.</ThemedText>
        <ThemedText>
          • Projetos só seus são apagados; os feitos com outras pessoas ou entidades continuam.
        </ThemedText>
        <ThemedText>• A exclusão vale para o app e para o site aquarioufpb.com.</ThemedText>
        <ThemedText>• Essa ação não pode ser desfeita.</ThemedText>
      </View>
      <ThemedText
        type="link"
        accessibilityRole="link"
        onPress={() => void WebBrowser.openBrowserAsync(ACCOUNT_DELETION_URL)}
      >
        Saiba o que é apagado e o que continua
      </ThemedText>

      {usuario ? <ThemedText themeColor="textSecondary">Conta: {usuario.email}</ThemedText> : null}

      <FormMessage type="error" message={error} />

      {unavailable ? (
        <>
          <FormMessage
            type="error"
            message={`Não foi possível excluir a conta automaticamente. Envie a solicitação para ${SUPPORT_EMAIL} e a equipe excluirá sua conta.`}
          />
          <Button title="Solicitar por e-mail" onPress={requestByEmail} />
        </>
      ) : (
        <Button
          title="Excluir minha conta"
          variant="danger"
          onPress={confirmDelete}
          loading={submitting}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.one },
});
