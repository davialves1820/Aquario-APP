import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import MapasScreen from "@/app/mapas/index";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);
// Gestos e animações nativas ficam fora do teste da tela; a matemática está em viewport.test.ts.
jest.mock("@/components/mapas/zoomable", () => ({
  Zoomable: ({ children }: { children: ReactNode }) => children,
}));

/** Simula o `onLayout` da área do mapa para a planta ser desenhada. */
function layoutMap() {
  return fireEvent(screen.getByTestId("mapa-area"), "layout", {
    nativeEvent: { layout: { width: 360, height: 400 } },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams.current = {};
});

describe("MapasScreen", () => {
  it("abre no térreo do CI e mostra as salas do andar", async () => {
    await render(<MapasScreen />);
    await layoutMap();

    expect(
      screen.getByRole("button", { name: "Filtrar por Térreo" }).props.accessibilityState
    ).toMatchObject({ selected: true });
    expect(screen.getByRole("button", { name: "CI T06, Sala de aula" })).toBeTruthy();
  });

  it("busca uma sala e a destaca no andar certo (3 toques)", async () => {
    await render(<MapasScreen />);

    await fireEvent.changeText(
      screen.getByLabelText("Buscar sala, laboratório ou professor"),
      "ci 312"
    );
    await fireEvent.press(screen.getByRole("button", { name: /^CI 312, CI, 3º Andar/ }));
    await layoutMap();

    expect(
      screen.getByRole("button", { name: "Filtrar por 3º Andar" }).props.accessibilityState
    ).toMatchObject({ selected: true });
    expect(screen.getByRole("button", { name: /^CI 312,/ }).props.accessibilityState).toMatchObject(
      { selected: true }
    );
    expect(screen.getByText("CI · 3º Andar", { exact: false })).toBeTruthy();
  });

  it("avisa quando a busca não encontra nada", async () => {
    await render(<MapasScreen />);

    await fireEvent.changeText(
      screen.getByLabelText("Buscar sala, laboratório ou professor"),
      "sala inexistente"
    );

    expect(screen.getByText("Nenhuma sala encontrada.")).toBeTruthy();
  });

  it("abre direto na sala da aula vinda do M02", async () => {
    mockSearchParams.current = { sala: "T 07" };
    await render(<MapasScreen />);
    await layoutMap();

    expect(screen.getByRole("button", { name: /^CI T07,/ }).props.accessibilityState).toMatchObject(
      { selected: true }
    );
    expect(screen.getByText("Laboratório de aula", { exact: false })).toBeTruthy();
  });

  it("preenche a busca quando a sala da aula não está nos mapas", async () => {
    mockSearchParams.current = { sala: "LIEPE 04" };
    await render(<MapasScreen />);

    expect(screen.getByText(/A sala LIEPE 04 não está nos mapas do CI/)).toBeTruthy();
    expect(screen.getByLabelText("Buscar sala, laboratório ou professor").props.value).toBe(
      "LIEPE 04"
    );
  });

  it("troca de prédio e seleciona sala tocando na planta", async () => {
    await render(<MapasScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Filtrar por LASER" }));
    await layoutMap();

    const sala = screen
      .getAllByRole("button")
      .find(button => String(button.props.accessibilityLabel).includes(", "));
    expect(sala).toBeTruthy();
    if (sala) {
      await fireEvent.press(sala);
    }
    expect(screen.queryByText(/Toque numa sala/)).toBeNull();
  });

  it("abre a entidade do laboratório da sala", async () => {
    mockSearchParams.current = { room: "ci-315" };
    await render(<MapasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Ver TRIL" }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/entidades/[slug]",
      params: { slug: "tril" },
    });
  });
});
