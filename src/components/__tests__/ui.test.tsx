import { fireEvent, render, screen } from "@testing-library/react-native";

import { ModulePlaceholder } from "@/components/module-placeholder";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";

describe("componentes de UI", () => {
  it("Button dispara onPress e expõe papel acessível", async () => {
    const onPress = jest.fn();
    await render(<Button title="Entrar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("Button fica desabilitado enquanto carrega", async () => {
    const onPress = jest.fn();
    await render(<Button title="Entrar" variant="secondary" loading onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button"));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByText("Entrar")).toBeNull();
  });

  it("TextField mostra rótulo e erro", async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="E-mail" error="Obrigatório" onChangeText={onChangeText} />);

    await fireEvent.changeText(screen.getByLabelText("E-mail"), "a@ufpb.br");

    expect(onChangeText).toHaveBeenCalledWith("a@ufpb.br");
    expect(screen.getByText("Obrigatório")).toBeTruthy();
  });

  it("ThemedText, ThemedView e ModulePlaceholder renderizam", async () => {
    await render(
      <ThemedView>
        <ThemedText type="link">Link</ThemedText>
        <ModulePlaceholder code="M02" title="Disciplinas" description="Horário" />
      </ThemedView>
    );

    expect(screen.getByText("Link")).toBeTruthy();
    expect(screen.getByRole("header", { name: "Disciplinas" })).toBeTruthy();
    expect(screen.getByText(/M02/)).toBeTruthy();
  });
});
