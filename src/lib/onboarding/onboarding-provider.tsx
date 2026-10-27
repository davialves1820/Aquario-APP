import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";

export const ONBOARDING_KEY = "aquario.onboarding.v1";

export type OnboardingStatus = "loading" | "pending" | "done";

type OnboardingContextValue = {
  status: OnboardingStatus;
  complete: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

/** Controla a exibição do onboarding apenas no primeiro acesso. */
export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<OnboardingStatus>("loading");

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then(value => setStatus(value ? "done" : "pending"))
      // Se o armazenamento falhar, não bloqueia o app.
      .catch(() => setStatus("done"));
  }, []);

  const complete = useCallback(async () => {
    setStatus("done");
    await AsyncStorage.setItem(ONBOARDING_KEY, new Date().toISOString());
  }, []);

  const value = useMemo(() => ({ status, complete }), [status, complete]);

  return <OnboardingContext value={value}>{children}</OnboardingContext>;
}

export function useOnboarding(): OnboardingContextValue {
  const context = use(OnboardingContext);
  if (!context) {
    throw new Error("useOnboarding deve ser usado dentro de <OnboardingProvider>");
  }
  return context;
}
