import { Link, Stack } from "expo-router";

import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Não encontrado" }} />
      <Screen>
        <ThemedText type="title">Página não encontrada</ThemedText>
        <Link href="/">
          <ThemedText type="link">Voltar ao início</ThemedText>
        </Link>
      </Screen>
    </>
  );
}
