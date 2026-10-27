import { QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useColorSchemeName } from "@/hooks/use-theme";
import { AuthProvider, useAuth } from "@/lib/auth/auth-provider";
import { OnboardingProvider, useOnboarding } from "@/lib/onboarding/onboarding-provider";
import { queryClient, setupQueryManagers } from "@/lib/query/query-client";

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { status } = useAuth();
  const onboarding = useOnboarding();
  const isLoading = status === "loading" || onboarding.status === "loading";

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    return null;
  }

  const showOnboarding = onboarding.status === "pending";
  const isAuthenticated = status === "authenticated";

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={showOnboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!showOnboarding && isAuthenticated}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="excluir-conta"
          options={{ presentation: "modal", headerShown: true, title: "Excluir conta" }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!showOnboarding && !isAuthenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorSchemeName();

  useEffect(() => setupQueryManagers(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
            <OnboardingProvider>
              <AuthProvider>
                <RootNavigator />
              </AuthProvider>
            </OnboardingProvider>
            <StatusBar style="auto" />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
