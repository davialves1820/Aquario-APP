import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { useSalas } from "@/hooks/use-salas";
import { saciService } from "@/lib/api/services/saci";
import { useAuth } from "@/lib/auth/auth-provider";
import { makeDisciplina } from "@/test-utils/disciplinas";

jest.mock("@/lib/api/services/saci", () => ({ saciService: { getAlocacao: jest.fn() } }));
jest.mock("@/lib/auth/auth-provider", () => ({ useAuth: jest.fn() }));

const disciplinas = [makeDisciplina()];
const alocacao = {
  semestre: "2026.2",
  turmas: [
    {
      id: 1,
      codigo: "CI001",
      nome: "Cálculo I",
      turma: "01",
      docente: "",
      horario: "35T23",
      bloco: "CI",
      sala: "106",
    },
  ],
};

let client: QueryClient;

function setup(items = disciplinas) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useSalas(items), { wrapper });
}

beforeEach(() => {
  jest.mocked(useAuth).mockReturnValue({ usuario: { centro: { sigla: "CI" } } } as never);
});
afterEach(() => {
  // Sem isso, os timers de gc das queries mantêm o processo do Jest vivo.
  client.clear();
  jest.clearAllMocks();
});

describe("useSalas", () => {
  it("resolve as salas pela oferta do centro do usuário", async () => {
    jest.mocked(saciService.getAlocacao).mockResolvedValueOnce(alocacao);

    const { result } = await setup();

    await waitFor(() => expect(result.current).toEqual({ ds1: "CI 106" }));
    expect(saciService.getAlocacao).toHaveBeenCalledWith("CI");
  });

  it("devolve vazio quando o SACI falha", async () => {
    jest.mocked(saciService.getAlocacao).mockRejectedValueOnce(new Error("fora do ar"));

    const { result } = await setup();

    await waitFor(() => expect(saciService.getAlocacao).toHaveBeenCalled());
    expect(result.current).toEqual({});
  });

  it("não consulta o SACI sem disciplinas", async () => {
    await setup([]);

    expect(saciService.getAlocacao).not.toHaveBeenCalled();
  });
});
