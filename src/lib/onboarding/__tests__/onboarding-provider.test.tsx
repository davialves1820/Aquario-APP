import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import {
  ONBOARDING_KEY,
  OnboardingProvider,
  useOnboarding,
} from "@/lib/onboarding/onboarding-provider";

function renderOnboarding() {
  return renderHook(() => useOnboarding(), { wrapper: OnboardingProvider });
}

describe("OnboardingProvider", () => {
  beforeEach(() => AsyncStorage.clear());

  it("fica pendente no primeiro acesso e conclui", async () => {
    const { result } = await renderOnboarding();
    await waitFor(() => expect(result.current.status).toBe("pending"));

    await act(() => result.current.complete());

    expect(result.current.status).toBe("done");
    await expect(AsyncStorage.getItem(ONBOARDING_KEY)).resolves.toBeTruthy();
  });

  it("não exibe de novo depois de concluído", async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, "2026-11-01");
    const { result } = await renderOnboarding();

    await waitFor(() => expect(result.current.status).toBe("done"));
  });

  it("não bloqueia o app se o armazenamento falhar", async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error("falha"));
    const { result } = await renderOnboarding();

    await waitFor(() => expect(result.current.status).toBe("done"));
  });

  it("exige o provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useOnboarding())).rejects.toThrow(/OnboardingProvider/);
  });
});
