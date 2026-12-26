import { onlineManager } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";

import { OfflineNotice } from "@/components/schedule/offline-notice";
import { OfflineScreenLayout } from "@/components/ui/offline-screen-layout";
import { ThemedText } from "@/components/ui/themed-text";

const AVISO = "Você está sem internet.";

afterEach(() => act(() => onlineManager.setOnline(true)));

const renderTela = (routeName: string, headerShown = true) =>
  render(
    <OfflineScreenLayout routeName={routeName} headerShown={headerShown}>
      <ThemedText>Conteúdo</ThemedText>
    </OfflineScreenLayout>
  );

describe("OfflineScreenLayout", () => {
  it("mostra o aviso quando a rede cai e esconde quando volta", async () => {
    await renderTela("vagas/index");
    expect(screen.queryByText(AVISO)).toBeNull();

    await act(() => onlineManager.setOnline(false));
    expect(screen.getByText(AVISO)).toBeTruthy();
    expect(screen.getByText("Conteúdo")).toBeTruthy();

    await act(() => onlineManager.setOnline(true));
    expect(screen.queryByText(AVISO)).toBeNull();
  });

  it("não repete o aviso em telas sem cabeçalho ou com aviso próprio", async () => {
    onlineManager.setOnline(false);
    await renderTela("(tabs)", false);
    await renderTela("busca");
    await renderTela("grade/index");
    expect(screen.queryByText(AVISO)).toBeNull();
  });
});

describe("OfflineNotice", () => {
  it("avisa que está sem internet quando não há dados salvos", async () => {
    onlineManager.setOnline(false);
    await render(<OfflineNotice isOffline={false} lastUpdated={null} />);
    expect(screen.getByText(AVISO)).toBeTruthy();
  });
});
