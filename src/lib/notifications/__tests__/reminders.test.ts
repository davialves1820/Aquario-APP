import * as Notifications from "expo-notifications";

import {
  cancelReminder,
  configureNotificationHandler,
  getFireDate,
  listReminders,
  reminderId,
  scheduleReminder,
} from "@/lib/notifications/reminders";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import { makeEvento } from "@/test-utils/calendario";

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: "date" },
}));
jest.mock("@/lib/notifications/permissions", () => ({
  requestNotificationPermission: jest.fn(),
}));

const mocked = jest.mocked(Notifications);
const permission = jest.mocked(requestNotificationPermission);
const evento = makeEvento(); // começa em 10/11/2026
const now = new Date(2026, 10, 1, 12);

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now });
  permission.mockResolvedValue(true);
});
afterEach(() => jest.useRealTimers());

describe("getFireDate", () => {
  it("dispara às 8h local, com a antecedência pedida", () => {
    expect(getFireDate(evento, 0, now)).toEqual(new Date(2026, 10, 10, 8));
    expect(getFireDate(evento, 1, now)).toEqual(new Date(2026, 10, 9, 8));
    expect(getFireDate(evento, 3, now)).toEqual(new Date(2026, 10, 7, 8));
  });

  it("retorna null quando o horário já passou", () => {
    expect(getFireDate(evento, 0, new Date(2026, 10, 10, 9))).toBeNull();
  });
});

describe("scheduleReminder", () => {
  it("agenda uma notificação local com id estável", async () => {
    const fire = await scheduleReminder(evento, 1);

    expect(fire).toEqual(new Date(2026, 10, 9, 8));
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith(reminderId("e1"));
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "calendario-e1",
        content: expect.objectContaining({ body: evento.descricao }),
        trigger: expect.objectContaining({ type: "date", date: fire }),
      })
    );
  });

  it("não agenda sem permissão", async () => {
    permission.mockResolvedValueOnce(false);

    await expect(scheduleReminder(evento, 1)).resolves.toBeNull();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it("não agenda horário no passado", async () => {
    jest.setSystemTime(new Date(2026, 10, 20));

    await expect(scheduleReminder(evento, 0)).resolves.toBeNull();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

describe("cancelReminder", () => {
  it("cancela pelo id do evento", async () => {
    await cancelReminder("e1");

    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith("calendario-e1");
  });
});

describe("listReminders", () => {
  it("devolve só os lembretes do calendário", async () => {
    const fireAt = new Date(2026, 10, 9, 8).getTime();
    mocked.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: "calendario-e1", content: { data: { eventoId: "e1", leadDays: 1, fireAt } } },
      { identifier: "outra-coisa", content: { data: {} } },
    ] as never);

    await expect(listReminders()).resolves.toEqual([
      { eventoId: "e1", leadDays: 1, fireDate: new Date(fireAt) },
    ]);
  });

  it("tolera notificação sem dados", async () => {
    mocked.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: "calendario-e2", content: { data: {} } },
    ] as never);

    await expect(listReminders()).resolves.toEqual([
      { eventoId: "e2", leadDays: 1, fireDate: null },
    ]);
  });
});

describe("configureNotificationHandler", () => {
  it("exibe o aviso com o app aberto", async () => {
    configureNotificationHandler();
    const handler = mocked.setNotificationHandler.mock.calls[0]?.[0];

    await expect(handler?.handleNotification({} as never)).resolves.toMatchObject({
      shouldShowBanner: true,
    });
  });
});
