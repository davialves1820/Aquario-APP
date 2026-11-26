import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { useCursosComGrade } from "@/hooks/use-academico";
import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { persistOptions } from "@/lib/query/persister";
import { queryKeys } from "@/lib/query/query-keys";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn() } }));

const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

afterEach(() => client.clear());

describe("useCursosComGrade", () => {
  it("busca todos os cursos (rota pública) e ordena pelo nome", async () => {
    jest.mocked(api.get).mockResolvedValue([
      { id: "k3", nome: "Engenharia de Robôs", centroId: "c1" },
      { id: "k1", nome: "Ciência da Computação", centroId: "c1" },
      { id: "k2", nome: "Ciência de Dados e Inteligência Artificial", centroId: "c1" },
    ]);

    const { result } = await renderHook(() => useCursosComGrade(), { wrapper });

    await waitFor(() => expect(result.current.data).toHaveLength(3));
    expect(api.get).toHaveBeenCalledWith(ENDPOINTS.CURSOS, { auth: false });
    expect(result.current.data?.map(curso => curso.id)).toEqual(["k1", "k2", "k3"]);
  });

  it("fica sob a raiz persistida, para o seletor funcionar offline", () => {
    const query = { queryKey: queryKeys.cursosComGrade, state: { status: "success" } };
    const shouldDehydrate = persistOptions.dehydrateOptions?.shouldDehydrateQuery;
    expect(shouldDehydrate?.(query as never)).toBe(true);
  });
});
