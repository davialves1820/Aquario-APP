import { useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { SUPPORT_EMAIL } from "@/constants/app";
import { Spacing } from "@/constants/theme";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";

/**
 * Exclusão de conta dentro do app (exigência da Google Play).
 * Usa `DELETE /usuarios/{id}`; enquanto o backend bloquear a autoexclusão (403) ou não
 * tiver a rota, oferece a solicitação por e-mail como alternativa.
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
      // 403: a rota `/usuarios/{id}` é de admin e bloqueia a autoexclusão. 404/405: rota inexistente.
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
        <ThemedText>• Seu perfil, disciplinas marcadas e preferências são apagados.</ThemedText>
        <ThemedText>• Você sai de todas as entidades das quais é membro.</ThemedText>
        <ThemedText>• A exclusão vale para o app e para o site aquarioufpb.com.</ThemedText>
        <ThemedText>• Essa ação não pode ser desfeita.</ThemedText>
      </View>

      {usuario ? <ThemedText themeColor="textSecondary">Conta: {usuario.email}</ThemedText> : null}

      <FormMessage type="error" message={error} />

      {unavailable ? (
        <>
          <FormMessage
            type="error"
            message={`A exclusão automática ainda não está disponível. Envie a solicitação para ${SUPPORT_EMAIL} e a equipe excluirá sua conta.`}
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
