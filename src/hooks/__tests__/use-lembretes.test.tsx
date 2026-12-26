import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useLembretes } from "@/hooks/use-lembretes";
import { cancelReminder, listReminders, scheduleReminder } from "@/lib/notifications/reminders";
import { makeEvento } from "@/test-utils/calendario";

jest.mock("@/lib/notifications/reminders", () => ({
  listReminders: jest.fn(),
  scheduleReminder: jest.fn(),
  cancelReminder: jest.fn(),
}));

const list = jest.mocked(listReminders);
const schedule = jest.mocked(scheduleReminder);
const cancel = jest.mocked(cancelReminder);

const clients: QueryClient[] = [];

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useLembretes(), { wrapper });
}

afterEach(async () => {
  await Promise.all(clients.map(client => client.cancelQueries()));
  clients.splice(0).forEach(client => client.clear());
  jest.clearAllMocks();
});

describe("useLembretes", () => {
  it("indexa os lembretes pendentes por evento", async () => {
    const reminder = { eventoId: "e1", leadDays: 1 as const, fireDate: null };
    list.mockResolvedValueOnce([reminder]);

    const { result } = await setup();

    await waitFor(() => expect(result.current.porEvento).toEqual({ e1: reminder }));
  });

  it("lista e agenda sem internet, porque o lembrete é local", async () => {
    onlineManager.setOnline(false);
    list.mockResolvedValue([]);
    schedule.mockResolvedValueOnce(new Date());
    const { result } = await setup();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.agendar({ evento: makeEvento(), leadDays: 1 });
    });

    expect(ok).toBe(true);
    expect(schedule).toHaveBeenCalledTimes(1);
    onlineManager.setOnline(true);
  });

  it("agenda e atualiza a lista", async () => {
    list.mockResolvedValue([]);
    schedule.mockResolvedValueOnce(new Date());
    const { result } = await setup();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));

    let ok = false;
    await act(async () => {
      ok = await result.current.agendar({ evento: makeEvento(), leadDays: 1 });
    });

    expect(ok).toBe(true);
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it("informa falha ao agendar sem permissão", async () => {
    list.mockResolvedValue([]);
    schedule.mockResolvedValueOnce(null);
    const { result } = await setup();

    let ok = true;
    await act(async () => {
      ok = await result.current.agendar({ evento: makeEvento(), leadDays: 1 });
    });

    expect(ok).toBe(false);
  });

  it("cancela o lembrete e atualiza a lista", async () => {
    list.mockResolvedValue([]);
    const { result } = await setup();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));

    await act(async () => {
      await result.current.cancelar("e1");
    });

    expect(cancel).toHaveBeenCalledWith("e1");
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });
});
