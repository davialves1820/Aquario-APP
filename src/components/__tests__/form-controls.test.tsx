import { fireEvent, render, screen } from "@testing-library/react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { SelectField } from "@/components/ui/select-field";

const options = [
  { value: "ci", label: "CI — Centro de Informática" },
  { value: "ct", label: "CT — Centro de Tecnologia" },
];

describe("SelectField", () => {
  it("abre a lista e seleciona uma opção", async () => {
    const onChange = jest.fn();
    await render(<SelectField label="Centro" value="" options={options} onChange={onChange} />);

    await fireEvent.press(screen.getByRole("button", { name: "Centro: Selecione" }));
    await fireEvent.press(screen.getByText("CT — Centro de Tecnologia"));

    expect(onChange).toHaveBeenCalledWith("ct");
  });

  it("mostra o valor atual, o erro e permite fechar", async () => {
    await render(
      <SelectField
        label="Centro"
        value="ci"
        options={options}
        onChange={jest.fn()}
        error="Obrigatório"
      />
    );

    expect(screen.getByText("Obrigatório")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Centro: CI — Centro de Informática" })
    );
    expect(screen.getByRole("radio", { checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
  });

  it("não abre quando desabilitado", async () => {
    await render(
      <SelectField label="Curso" value="" options={options} onChange={jest.fn()} disabled />
    );

    await fireEvent.press(screen.getByRole("button", { name: /Curso/ }));

    expect(screen.queryByText("CT — Centro de Tecnologia")).toBeNull();
  });
});

describe("FormMessage e variantes do Button", () => {
  it("renderiza mensagens de erro e sucesso, e nada sem mensagem", async () => {
    const { rerender } = await render(<FormMessage type="error" message="Falhou" />);
    expect(screen.getByRole("alert")).toBeTruthy();

    await rerender(<FormMessage type="success" message="Enviado" />);
    expect(screen.getByText("Enviado")).toBeTruthy();

    await rerender(<FormMessage type="error" />);
    expect(screen.queryByText("Enviado")).toBeNull();
  });

  it("renderiza as variantes danger e ghost", async () => {
    await render(
      <>
        <Button title="Excluir" variant="danger" />
        <Button title="Pular" variant="ghost" />
      </>
    );

    expect(screen.getByRole("button", { name: "Excluir" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pular" })).toBeTruthy();
  });
});
