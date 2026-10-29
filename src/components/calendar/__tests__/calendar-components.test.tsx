import { fireEvent, render, screen } from "@testing-library/react-native";

import { CategoriaFilter } from "@/components/calendar/categoria-filter";
import { EventoCard } from "@/components/calendar/evento-card";
import { makeEvento } from "@/test-utils/calendario";

jest.mock("@/lib/notifications/reminders", () => ({
  ...jest.requireActual("@/lib/notifications/reminders"),
  getFireDate: jest.fn((_evento: unknown, days: number) => (days === 3 ? null : new Date())),
}));

describe("CategoriaFilter", () => {
  it("seleciona uma categoria e volta para todas", async () => {
    const onSelect = jest.fn();
    await render(
      <CategoriaFilter
        categorias={["FERIADO", "REMATRICULA"]}
        selected="FERIADO"
        onSelect={onSelect}
      />
    );

    await fireEvent.press(screen.getByLabelText("Filtrar por Rematrícula"));
    expect(onSelect).toHaveBeenCalledWith("REMATRICULA");

    await fireEvent.press(screen.getByLabelText("Filtrar por Todas"));
    expect(onSelect).toHaveBeenCalledWith(null);
    expect(screen.getByLabelText("Filtrar por Feriado").props.accessibilityState.selected).toBe(
      true
    );
  });
});

describe("EventoCard", () => {
  const evento = makeEvento();

  it("agenda o lembrete escolhido", async () => {
    const onSchedule = jest.fn();
    await render(<EventoCard evento={evento} onSchedule={onSchedule} onCancel={jest.fn()} />);

    await fireEvent.press(screen.getByLabelText(`Lembrar 1 dia antes: ${evento.descricao}`));

    expect(onSchedule).toHaveBeenCalledWith(evento, 1);
  });

  it("desabilita a antecedência cujo horário já passou", async () => {
    await render(<EventoCard evento={evento} onSchedule={jest.fn()} onCancel={jest.fn()} />);

    expect(
      screen.getByLabelText(`Lembrar 3 dias antes: ${evento.descricao}`).props.accessibilityState
        .disabled
    ).toBe(true);
  });

  it("mostra o lembrete ativo e permite cancelar", async () => {
    const onCancel = jest.fn();
    const reminder = {
      eventoId: evento.id,
      leadDays: 1 as const,
      fireDate: new Date(2026, 10, 9, 8),
    };
    await render(
      <EventoCard evento={evento} reminder={reminder} onSchedule={jest.fn()} onCancel={onCancel} />
    );

    expect(screen.getByText("Lembrete ativo para 09/11 às 08h.")).toBeTruthy();
    await fireEvent.press(
      screen.getByLabelText(`Cancelar lembrete 1 dia antes: ${evento.descricao}`)
    );

    expect(onCancel).toHaveBeenCalledWith(evento);
  });

  it("não oferece lembrete para evento encerrado", async () => {
    await render(<EventoCard evento={evento} past onSchedule={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.queryByText("Lembrar-me:")).toBeNull();
  });
});
