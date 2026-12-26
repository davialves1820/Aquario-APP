import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useBuscaDisciplinas, useEditarDisciplinas } from "@/hooks/use-editar-disciplinas";
import { minhasDisciplinasService } from "@/lib/api/services/minhas-disciplinas";
import { queryKeys } from "@/lib/query/query-keys";
import { makeDisciplina } from "@/test-utils/disciplinas";

jest.mock("@/lib/api/services/minhas-disciplinas", () => ({
  ...jest.requireActual("@/lib/api/services/minhas-disciplinas"),
  minhasDisciplinasService: {
    doSemestreAtivo: jest.fn(),
    salvarSemestreAtivo: jest.fn(),
    buscarDisciplinas: jest.fn(),
  },
}));

const mocked = jest.mocked(minhasDisciplinasService);
const calculo = makeDisciplina({ id: "a", disciplinaCodigo: "CI001" });
const fisica = makeDisciplina({ id: "b", disciplinaCodigo: "CI002", horario: "24M12" });

let client: QueryClient;

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  // `gcTime: 0` nas mutações: o timer padrão (5 min) mantém o Jest vivo depois dos testes.
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { gcTime: 0 } },
  });
  client.setQueryData(queryKeys.minhasDisciplinas, {
    semestreLetivoId: "s1",
    disciplinas: [calculo, fisica],
  });
});

afterEach(() => {
  client.clear();
  jest.clearAllMocks();
});

describe("useEditarDisciplinas", () => {
  it("adiciona mantendo as disciplinas atuais e atualiza o cache", async () => {
    const nova = makeDisciplina({ id: "c", disciplinaCodigo: "CI003" });
    mocked.salvarSemestreAtivo.mockResolvedValueOnce({
      semestreLetivoId: "s1",
      disciplinas: [calculo, fisica, nova],
    });
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() => result.current.adicionar({ codigoDisciplina: "CI003", turma: "01" }));

    expect(mocked.salvarSemestreAtivo).toHaveBeenCalledWith([
      expect.objectContaining({ codigoDisciplina: "CI001" }),
      expect.objectContaining({ codigoDisciplina: "CI002" }),
      { codigoDisciplina: "CI003", turma: "01" },
    ]);
    expect(
      client.getQueryData<{ disciplinas: unknown[] }>(queryKeys.minhasDisciplinas)?.disciplinas
    ).toHaveLength(3);
  });

  it("busca a lista antes de gravar quando ela ainda não carregou", async () => {
    client.clear();
    mocked.doSemestreAtivo.mockResolvedValueOnce({
      semestreLetivoId: "s1",
      disciplinas: [calculo, fisica],
    });
    mocked.salvarSemestreAtivo.mockResolvedValueOnce({ semestreLetivoId: "s1", disciplinas: [] });
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() => result.current.adicionar({ codigoDisciplina: "CI003", turma: "01" }));

    expect(mocked.salvarSemestreAtivo.mock.calls[0]?.[0].map(d => d.codigoDisciplina)).toEqual([
      "CI001",
      "CI002",
      "CI003",
    ]);
  });

  it("não grava nada quando a lista atual não pôde ser carregada", async () => {
    client.clear();
    mocked.doSemestreAtivo.mockRejectedValueOnce(new Error("sem rede"));
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(async () => {
      await expect(
        result.current.adicionar({ codigoDisciplina: "CI003", turma: "01" })
      ).rejects.toThrow("sem rede");
    });

    expect(mocked.salvarSemestreAtivo).not.toHaveBeenCalled();
  });

  it("troca a turma quando a disciplina já está na grade", async () => {
    mocked.salvarSemestreAtivo.mockResolvedValueOnce({ semestreLetivoId: "s1", disciplinas: [] });
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() => result.current.adicionar({ codigoDisciplina: "CI001", turma: "02" }));

    const enviado = mocked.salvarSemestreAtivo.mock.calls[0]?.[0] ?? [];
    expect(enviado.filter(d => d.codigoDisciplina === "CI001")).toEqual([
      { codigoDisciplina: "CI001", turma: "02" },
    ]);
    expect(enviado).toHaveLength(2);
  });

  it("adiciona várias trocando a turma das repetidas", async () => {
    mocked.salvarSemestreAtivo.mockResolvedValueOnce({ semestreLetivoId: "s1", disciplinas: [] });
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() =>
      result.current.adicionarVarias([
        { codigoDisciplina: "CI001", turma: "05" },
        { codigoDisciplina: "CI009", turma: "01" },
      ])
    );

    expect(mocked.salvarSemestreAtivo).toHaveBeenCalledWith([
      expect.objectContaining({ codigoDisciplina: "CI002" }),
      { codigoDisciplina: "CI001", turma: "05" },
      { codigoDisciplina: "CI009", turma: "01" },
    ]);
  });

  it("remove pelo id", async () => {
    mocked.salvarSemestreAtivo.mockResolvedValueOnce({
      semestreLetivoId: "s1",
      disciplinas: [fisica],
    });
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() => result.current.remover("a"));

    expect(mocked.salvarSemestreAtivo).toHaveBeenCalledWith([
      expect.objectContaining({ codigoDisciplina: "CI002" }),
    ]);
  });

  it("propaga erros sem mexer no cache", async () => {
    mocked.salvarSemestreAtivo.mockRejectedValueOnce(new Error("offline"));
    const { result } = await renderHook(() => useEditarDisciplinas(), { wrapper });

    await act(() => expect(result.current.remover("a")).rejects.toThrow("offline"));

    expect(
      client.getQueryData<{ disciplinas: unknown[] }>(queryKeys.minhasDisciplinas)?.disciplinas
    ).toHaveLength(2);
  });
});

describe("useBuscaDisciplinas", () => {
  it("só busca a partir de 2 caracteres", async () => {
    mocked.buscarDisciplinas.mockResolvedValue([{ id: "d1", codigo: "CI001", nome: "Cálculo I" }]);
    const { result, rerender } = await renderHook(
      ({ texto }: { texto: string }) => useBuscaDisciplinas(texto),
      { wrapper, initialProps: { texto: "c" } }
    );

    await act(() => new Promise<void>(resolve => setTimeout(resolve, 350)));
    expect(mocked.buscarDisciplinas).not.toHaveBeenCalled();

    await rerender({ texto: "calc" });
    await waitFor(() => expect(result.current.data).toHaveLength(1), { timeout: 2000 });
    expect(mocked.buscarDisciplinas).toHaveBeenCalledWith("calc");
  });
});
