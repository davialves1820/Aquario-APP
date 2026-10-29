import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { useCalendarioAcademico } from "@/hooks/use-calendario-academico";
import { ApiError } from "@/lib/api/api-error";
import { calendarioAcademicoService } from "@/lib/api/services/calendario-academico";
import { queryKeys } from "@/lib/query/query-keys";
import { makeEvento } from "@/test-utils/calendario";

jest.mock("@/lib/api/services/calendario-academico", () => ({
  calendarioAcademicoService: { listarSemestres: jest.fn(), buscarSemestre: jest.fn() },
}));

const mocked = jest.mocked(calendarioAcademicoService);
const semestre = {
  id: "s1",
  nome: "2026.2",
  dataInicio: "2026-08-28T03:00:00.000Z",
  dataFim: "2099-12-16T03:00:00.000Z",
};
const detalhe = { ...semestre, eventos: [makeEvento()] };

const clients: QueryClient[] = [];

async function setup(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  clients.push(client);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...(await renderHook(() => useCalendarioAcademico(), { wrapper })) };
}

afterEach(async () => {
  await Promise.all(clients.map(client => client.cancelQueries()));
  clients.splice(0).forEach(client => client.clear());
  onlineManager.setOnline(true);
  jest.clearAllMocks();
});

describe("useCalendarioAcademico", () => {
  it("carrega os eventos do semestre em curso", async () => {
    mocked.listarSemestres.mockResolvedValueOnce([semestre]);
    mocked.buscarSemestre.mockResolvedValueOnce(detalhe);

    const { result } = await setup();

    await waitFor(() => expect(result.current.eventos).toHaveLength(1));
    expect(mocked.buscarSemestre).toHaveBeenCalledWith("s1");
    expect(result.current.isOffline).toBe(false);
    expect(result.current.lastUpdated).toBeInstanceOf(Date);
  });

  it("abre do cache sem rede", async () => {
    onlineManager.setOnline(false);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.calendarioAcademico, [semestre]);
    client.setQueryData(queryKeys.calendarioSemestre("s1"), detalhe);

    const { result } = await setup(client);

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.eventos).toHaveLength(1);
    expect(mocked.listarSemestres).not.toHaveBeenCalled();
    expect(mocked.buscarSemestre).not.toHaveBeenCalled();
  });

  it("indica cache quando a atualização falha", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.calendarioAcademico, [semestre]);
    client.setQueryData(queryKeys.calendarioSemestre("s1"), detalhe);
    mocked.listarSemestres.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));
    mocked.buscarSemestre.mockRejectedValueOnce(new ApiError(0, { code: "NETWORK_ERROR" }));

    const { result } = await setup(client);

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.isError).toBe(false);
    expect(result.current.eventos).toHaveLength(1);
  });

  it("informa erro quando nunca houve dados", async () => {
    mocked.listarSemestres.mockRejectedValueOnce(new ApiError(500, {}));

    const { result } = await setup();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isOffline).toBe(false);
  });

  it("informa quando não há semestres", async () => {
    mocked.listarSemestres.mockResolvedValueOnce([]);

    const { result } = await setup();

    await waitFor(() => expect(result.current.isEmpty).toBe(true));
    expect(result.current.isPending).toBe(false);
    expect(mocked.buscarSemestre).not.toHaveBeenCalled();
  });

  it("refetch atualiza a lista e o semestre", async () => {
    mocked.listarSemestres.mockResolvedValue([semestre]);
    mocked.buscarSemestre.mockResolvedValue(detalhe);
    const { result } = await setup();
    await waitFor(() => expect(result.current.eventos).toHaveLength(1));

    await result.current.refetch();

    expect(mocked.listarSemestres).toHaveBeenCalledTimes(2);
    expect(mocked.buscarSemestre).toHaveBeenCalledTimes(2);
  });
});
