import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { usePlanejadorDados } from "@/hooks/use-planejador";
import { planejadorService } from "@/lib/api/services/planejador";
import { makeDadosAcademicos } from "@/test-utils/sigaa";

const mockSigaa = { snapshot: null as unknown, isPending: false, conectado: false };

jest.mock("@/hooks/use-dados-academicos", () => ({ useDadosAcademicos: () => mockSigaa }));
jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: { curso: { id: "k1", nome: "Ciência da Computação" } } }),
}));
jest.mock("@/lib/api/services/planejador", () => ({
  planejadorService: {
    cursos: jest.fn(),
    ofertas: jest.fn(),
    grade: jest.fn(),
    concluidasManuais: jest.fn(),
  },
}));

const servico = jest.mocked(planejadorService);
let client: QueryClient;

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  mockSigaa.snapshot = null;
  servico.cursos.mockResolvedValue([
    { id: "1626669", name: "CIÊNCIA DA COMPUTAÇÃO", campus: "João Pessoa", modality: "Presencial" },
    {
      id: "1626865",
      name: "ENGENHARIA DA COMPUTAÇÃO",
      campus: "João Pessoa",
      modality: "Presencial",
    },
  ]);
  servico.grade.mockResolvedValue(null);
  servico.concluidasManuais.mockResolvedValue(["CI001"]);
  servico.ofertas.mockResolvedValue({ offers: [] } as never);
});

afterEach(() => {
  client.clear();
  jest.clearAllMocks();
});

describe("usePlanejadorDados", () => {
  it("identifica o curso pelo perfil e consulta a oferta do próximo semestre", async () => {
    const { result } = await renderHook(() => usePlanejadorDados(null, null), { wrapper });

    await waitFor(() => expect(result.current.cursoId).toBe("1626669"));
    expect(result.current.semestre).toBe(result.current.semestrePadrao);
    await waitFor(() =>
      expect(servico.ofertas).toHaveBeenCalledWith("1626669", result.current.semestrePadrao)
    );
    expect(servico.grade).toHaveBeenCalledWith("k1", null);
    await waitFor(() => expect(result.current.academico.completedCodes).toEqual(["CI001"]));
  });

  it("respeita o curso e o semestre escolhidos e usa o currículo do SIGAA", async () => {
    const snapshot = makeDadosAcademicos().snapshot!;
    // O snapshot completo da API também traz componentes e a carga do semestre.
    mockSigaa.snapshot = {
      ...snapshot,
      payload: {
        ...snapshot.payload,
        curriculum: {
          ...snapshot.payload.curriculum,
          components: [],
          semesterWorkload: { minimum: null, maximum: null },
        },
      },
    };
    const { result } = await renderHook(() => usePlanejadorDados("1626865", "2026.2"), { wrapper });

    await waitFor(() => expect(servico.ofertas).toHaveBeenCalledWith("1626865", "2026.2"));
    expect(result.current.semestrePadrao).toBe("2027.1");
    expect(servico.grade).toHaveBeenCalledWith("k1", "CC2023");
  });

  it("espera o SIGAA antes de escolher o semestre padrão", async () => {
    mockSigaa.isPending = true;
    const { result } = await renderHook(() => usePlanejadorDados(null, null), { wrapper });

    expect(result.current.semestre).toBeNull();
    mockSigaa.isPending = false;
  });
});
