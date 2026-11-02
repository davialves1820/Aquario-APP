import { fireEvent, render, screen } from "@testing-library/react-native";

import { NextClassCard } from "@/components/schedule/next-class-card";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { WeeklySchedule } from "@/components/schedule/weekly-schedule";
import { buildWeeklySchedule } from "@/lib/schedule/horario";
import { makeDisciplina } from "@/test-utils/disciplinas";
import { mockRouter } from "@/test-utils/expo-router-mock";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);

beforeEach(() => jest.clearAllMocks());

describe("NextClassCard", () => {
  it("mostra disciplina, dia e horário", async () => {
    const aula = {
      day: 3,
      start: "14:00",
      end: "16:00",
      emAndamento: false,
      disciplina: makeDisciplina(),
    };
    await render(<NextClassCard aula={aula} />);

    expect(screen.getByText("Próxima aula")).toBeTruthy();
    expect(screen.getByText("Cálculo I")).toBeTruthy();
    expect(screen.getByText("Terça, 14:00 às 16:00")).toBeTruthy();
    expect(screen.getByLabelText(/Próxima aula: Cálculo I\. Terça, 14:00 às 16:00/)).toBeTruthy();
  });

  it("mostra a sala quando conhecida", async () => {
    const aula = {
      day: 3,
      start: "14:00",
      end: "16:00",
      emAndamento: false,
      disciplina: makeDisciplina(),
    };
    await render(<NextClassCard aula={aula} sala="CI 106" />);

    expect(screen.getByText("Sala CI 106")).toBeTruthy();
    expect(screen.getByLabelText(/Terça, 14:00 às 16:00\. Sala CI 106\./)).toBeTruthy();
  });

  it("avisa quando a aula está em andamento", async () => {
    const aula = {
      day: 3,
      start: "14:00",
      end: "16:00",
      emAndamento: true,
      disciplina: makeDisciplina(),
    };
    await render(<NextClassCard aula={aula} />);

    expect(screen.getByText("Aula em andamento")).toBeTruthy();
  });

  it("explica quando não há aula", async () => {
    await render(<NextClassCard aula={null} />);

    expect(screen.getByText(/Nenhuma aula com horário/)).toBeTruthy();
  });
});

describe("WeeklySchedule", () => {
  it("lista as aulas por dia", async () => {
    const dias = buildWeeklySchedule([makeDisciplina()]);
    await render(<WeeklySchedule dias={dias} />);

    expect(screen.getByText("Terça")).toBeTruthy();
    expect(screen.getByText("Quinta")).toBeTruthy();
    expect(screen.getAllByLabelText("Cálculo I, das 14:00 às 16:00")).toHaveLength(2);
  });

  it("mostra a sala nas aulas quando conhecida", async () => {
    const dias = buildWeeklySchedule([makeDisciplina()]);
    await render(<WeeklySchedule dias={dias} salas={{ ds1: "CI 106" }} />);

    expect(screen.getAllByLabelText("Cálculo I, das 14:00 às 16:00, sala CI 106")).toHaveLength(2);
  });

  it("abre a sala da aula no mapa", async () => {
    const dias = buildWeeklySchedule([makeDisciplina()]);
    await render(<WeeklySchedule dias={dias} salas={{ ds1: "CI 106" }} />);

    const [aula] = screen.getAllByRole("button", { name: /sala CI 106/ });
    if (aula) {
      await fireEvent.press(aula);
    }
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/mapas",
      params: { sala: "CI 106" },
    });
  });

  it("aulas sem sala não são botões", async () => {
    const dias = buildWeeklySchedule([makeDisciplina()]);
    await render(<WeeklySchedule dias={dias} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("explica quando não há horários", async () => {
    await render(<WeeklySchedule dias={[]} />);

    expect(screen.getByText(/ainda não tem disciplinas com horário/)).toBeTruthy();
  });
});

describe("OfflineNotice", () => {
  const updated = new Date(2026, 10, 2, 9, 5);

  it("avisa que os dados vêm do cache e quando foram atualizados", async () => {
    await render(<OfflineNotice isOffline lastUpdated={updated} />);

    expect(screen.getByText("Sem conexão: mostrando dados salvos.")).toBeTruthy();
    expect(screen.getByText("Atualizado em 02/11 às 09:05.")).toBeTruthy();
  });

  it("mostra só a hora da atualização quando online", async () => {
    await render(<OfflineNotice isOffline={false} lastUpdated={updated} />);

    expect(screen.queryByText(/Sem conexão/)).toBeNull();
    expect(screen.getByText("Atualizado em 02/11 às 09:05.")).toBeTruthy();
  });

  it("não mostra nada sem dados", async () => {
    await render(<OfflineNotice isOffline={false} lastUpdated={null} />);

    expect(screen.queryByText(/Atualizado/)).toBeNull();
  });
});
