import { Stack } from "expo-router";

import { useTheme } from "@/hooks/use-theme";

export default function AuthLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.primary,
        headerTitleStyle: { color: theme.text },
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="cadastro" options={{ title: "Criar conta" }} />
      <Stack.Screen name="esqueci-senha" options={{ title: "Recuperar senha" }} />
      <Stack.Screen name="verificar-email" options={{ title: "Verifique seu e-mail" }} />
    </Stack>
  );
}
