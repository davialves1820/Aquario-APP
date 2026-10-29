import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { useMinhasDisciplinas } from "@/hooks/use-minhas-disciplinas";
import { ApiError } from "@/lib/api/api-error";
import { minhasDisciplinasService } from "@/lib/api/services/minhas-disciplinas";
import { queryKeys } from "@/lib/query/query-keys";
import { makeDisciplina } from "@/test-utils/disciplinas";

jest.mock("@/lib/api/services/minhas-disciplinas", () => ({
  minhasDisciplinasService: { doSemestreAtivo: jest.fn() },
}));

const mocked = jest.mocked(minhasDisciplinasService);
const response = { semestreLetivoId: "s1", disciplinas: [makeDisciplina()] };

const clients: QueryClient[] = [];

async function setup(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  clients.push(client);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...(await renderHook(() => useMinhasDisciplinas(), { wrapper })) };
}

afterEach(async () => {
  // Fetches pausados (sem rede) e timers de gc mantêm o processo do Jest vivo se ficarem pendentes.
  await Promise.all(clients.map(client => client.cancelQueries()));
  clients.splice(0).forEach(client => client.clear());
  onlineManager.setOnline(true);
  jest.clearAllMocks();
});

describe("useMinhasDisciplinas", () => {
  it("carrega as disciplinas e informa a última atualização", async () => {
    mocked.doSemestreAtivo.mockResolvedValueOnce(response);

    const { result } = await setup();

    await waitFor(() => expect(result.current.disciplinas).toHaveLength(1));
    expect(result.current.isOffline).toBe(false);
    expect(result.current.lastUpdated).toBeInstanceOf(Date);
  });

  it("indica dados do cache quando a atualização falha", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.minhasDisciplinas, response);
    mocked.doSemestreAtivo.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));

    const { result } = await setup(client);

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.disciplinas).toHaveLength(1);
  });

  it("indica cache quando não há rede (modo avião)", async () => {
    onlineManager.setOnline(false);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.minhasDisciplinas, response);

    const { result } = await setup(client);

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.fetchStatus).toBe("paused");
    expect(mocked.doSemestreAtivo).not.toHaveBeenCalled();
    expect(result.current.disciplinas).toHaveLength(1);
  });

  it("indica cache sem rede mesmo com o cache ainda fresco", async () => {
    onlineManager.setOnline(false);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
    });
    client.setQueryData(queryKeys.minhasDisciplinas, response);

    const { result } = await setup(client);

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.fetchStatus).toBe("idle");
    expect(mocked.doSemestreAtivo).not.toHaveBeenCalled();
  });

  it("não marca offline quando nunca houve dados", async () => {
    mocked.doSemestreAtivo.mockRejectedValueOnce(new ApiError(500, {}));

    const { result } = await setup();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isOffline).toBe(false);
    expect(result.current.disciplinas).toEqual([]);
  });
});
