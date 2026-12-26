import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { OfflineScreenLayout } from "@/components/ui/offline-screen-layout";
import { useNotificationLinks } from "@/hooks/use-notification-links";
import { useColorSchemeName } from "@/hooks/use-theme";
import { AuthProvider, useAuth } from "@/lib/auth/auth-provider";
import { OnboardingProvider, useOnboarding } from "@/lib/onboarding/onboarding-provider";
import { configureNotificationHandler } from "@/lib/notifications/reminders";
import { persistOptions } from "@/lib/query/persister";
import { queryClient, setupQueryManagers } from "@/lib/query/query-client";

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { status } = useAuth();
  const onboarding = useOnboarding();
  const isLoading = status === "loading" || onboarding.status === "loading";
  useNotificationLinks(!isLoading && status === "authenticated" && onboarding.status !== "pending");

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
    <Stack
      screenOptions={{ headerShown: false }}
      screenLayout={({ children, options, route }) => (
        <OfflineScreenLayout routeName={route.name} headerShown={options.headerShown === true}>
          {children}
        </OfflineScreenLayout>
      )}
    >
      <Stack.Protected guard={showOnboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!showOnboarding && isAuthenticated}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="excluir-conta"
          options={{ presentation: "modal", headerShown: true, title: "Excluir conta" }}
        />
        <Stack.Screen
          name="grade/index"
          options={{ headerShown: true, title: "Grade curricular" }}
        />
        <Stack.Screen name="grade/[codigo]" options={{ headerShown: true, title: "Disciplina" }} />
        <Stack.Screen name="entidades/index" options={{ headerShown: true, title: "Entidades" }} />
        <Stack.Screen name="entidades/[slug]" options={{ headerShown: true, title: "Entidade" }} />
        <Stack.Screen name="projetos/index" options={{ headerShown: true, title: "Projetos" }} />
        <Stack.Screen name="projetos/[slug]" options={{ headerShown: true, title: "Projeto" }} />
        <Stack.Screen name="projetos/novo" options={{ headerShown: true, title: "Novo projeto" }} />
        <Stack.Screen
          name="projetos/editar/[slug]"
          options={{ headerShown: true, title: "Editar projeto" }}
        />
        <Stack.Screen name="mapas/index" options={{ headerShown: true, title: "Mapas do CI" }} />
        <Stack.Screen name="guias/index" options={{ headerShown: true, title: "Guias" }} />
        <Stack.Screen name="guias/[...partes]" options={{ headerShown: true, title: "Guia" }} />
        <Stack.Screen name="vagas/index" options={{ headerShown: true, title: "Vagas" }} />
        <Stack.Screen name="vagas/[id]" options={{ headerShown: true, title: "Vaga" }} />
        <Stack.Screen name="vagas/nova" options={{ headerShown: true, title: "Divulgar vaga" }} />
        <Stack.Screen
          name="turmas/adicionar"
          options={{ headerShown: true, title: "Adicionar disciplina" }}
        />
        <Stack.Screen
          name="turmas/manual"
          options={{ headerShown: true, title: "Horário manual" }}
        />
        <Stack.Screen
          name="editar-perfil"
          options={{ headerShown: true, title: "Editar perfil" }}
        />
        <Stack.Screen name="academico" options={{ headerShown: true, title: "Dados acadêmicos" }} />
        <Stack.Screen
          name="vinculos/index"
          options={{ headerShown: true, title: "Minhas entidades" }}
        />
        <Stack.Screen name="usuarios/[slug]" options={{ headerShown: true, title: "Perfil" }} />
        <Stack.Screen
          name="planejador/index"
          options={{ headerShown: true, title: "Planejador de matrícula" }}
        />
        <Stack.Screen name="busca" options={{ headerShown: true, title: "Buscar" }} />
        <Stack.Screen name="notificacoes" options={{ headerShown: true, title: "Notificações" }} />
        <Stack.Screen name="sobre" options={{ headerShown: true, title: "Sobre o Aquário" }} />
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
  useEffect(() => configureNotificationHandler(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
            <OnboardingProvider>
              <AuthProvider>
                <RootNavigator />
              </AuthProvider>
            </OnboardingProvider>
            <StatusBar style="auto" />
          </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
