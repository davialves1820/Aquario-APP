import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useGradeCurricular, useMarcarDisciplina } from "@/hooks/use-grade-curricular";
import { ApiError } from "@/lib/api/api-error";
import { curriculoService } from "@/lib/api/services/curriculo";
import { minhasDisciplinasService } from "@/lib/api/services/minhas-disciplinas";
import { queryKeys } from "@/lib/query/query-keys";
import { makeGrade } from "@/test-utils/curriculo";
import { makeDisciplina } from "@/test-utils/disciplinas";
import type { Usuario } from "@/types/usuario";

jest.mock("@/lib/api/services/curriculo", () => ({
  curriculoService: {
    grade: jest.fn(),
    concluidas: jest.fn(),
    sigaa: jest.fn(),
    marcar: jest.fn(),
  },
}));
jest.mock("@/lib/api/services/minhas-disciplinas", () => ({
  minhasDisciplinasService: { doSemestreAtivo: jest.fn() },
}));
const usuario = { curso: { id: "k1", nome: "Ciência da Computação" } } as Usuario;
jest.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => ({ usuario }) }));

const service = jest.mocked(curriculoService);
const clients: QueryClient[] = [];

function wrapperFor(client: QueryClient) {
  clients.push(client);
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

function newClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { gcTime: 0 } },
  });
}

beforeEach(() => {
  service.grade.mockResolvedValue(makeGrade());
  service.concluidas.mockResolvedValue({ disciplinaIds: ["d-CI001"] });
  service.sigaa.mockResolvedValue(null);
  jest.mocked(minhasDisciplinasService.doSemestreAtivo).mockResolvedValue({
    semestreLetivoId: "s1",
    disciplinas: [makeDisciplina({ disciplinaId: "d-CI002" })],
  });
});

afterEach(async () => {
  await Promise.all(clients.map(client => client.cancelQueries()));
  clients.splice(0).forEach(client => client.clear());
  onlineManager.setOnline(true);
  jest.clearAllMocks();
});

describe("useGradeCurricular", () => {
  it("busca a grade do curso do usuário e combina os status", async () => {
    const { result } = await renderHook(() => useGradeCurricular(), {
      wrapper: wrapperFor(newClient()),
    });

    await waitFor(() => expect(result.current.statusMap.get("d-CI002")?.status).toBe("cursando"));
    expect(service.grade).toHaveBeenCalledWith("k1");
    expect(result.current.statusMap.get("d-CI001")?.status).toBe("concluida");
    expect(result.current.byCodigo.get("CI003")?.nome).toBe("Cálculo III");
    expect(result.current.curriculoSigaaDivergente).toBeNull();
    expect(result.current.isOffline).toBe(false);
  });

  it("busca a grade de outro curso e cruza com o que o usuário já cursou", async () => {
    service.grade.mockResolvedValue({
      ...makeGrade(),
      cursoId: "k2",
      cursoNome: "Eng. da Computação",
    });
    service.sigaa.mockResolvedValue({ codigo: "999999 - 2020.1", componentes: [] });

    const { result } = await renderHook(() => useGradeCurricular("k2"), {
      wrapper: wrapperFor(newClient()),
    });

    await waitFor(() => expect(result.current.statusMap.get("d-CI002")?.status).toBe("cursando"));
    expect(service.grade).toHaveBeenCalledWith("k2");
    expect(result.current.cursoId).toBe("k2");
    expect(result.current.isProprioCurso).toBe(false);
    expect(result.current.statusMap.get("d-CI001")?.status).toBe("concluida");
    // A divergência de currículo do SIGAA só faz sentido no curso do usuário.
    expect(result.current.curriculoSigaaDivergente).toBeNull();
  });

  it("guarda a grade de cada curso numa entrada própria do cache", async () => {
    const client = newClient();
    const { result, rerender } = await renderHook(
      ({ curso }: { curso?: string }) => useGradeCurricular(curso),
      { wrapper: wrapperFor(client), initialProps: { curso: undefined } }
    );
    await waitFor(() => expect(result.current.grade).toBeDefined());
    expect(result.current.isProprioCurso).toBe(true);

    await rerender({ curso: "k2" });
    await waitFor(() => expect(client.getQueryData(queryKeys.gradeCurricular("k2"))).toBeDefined());
    expect(client.getQueryData(queryKeys.gradeCurricular("k1"))).toBeDefined();
    expect(service.grade).toHaveBeenCalledTimes(2);
  });

  it("avisa quando o currículo do SIGAA é outro", async () => {
    service.sigaa.mockResolvedValue({ codigo: "999999 - 2020.1", componentes: [] });

    const { result } = await renderHook(() => useGradeCurricular(), {
      wrapper: wrapperFor(newClient()),
    });

    await waitFor(() => expect(result.current.curriculoSigaaDivergente).toBe("999999 - 2020.1"));
  });

  it("mostra a grade mesmo se as marcações falharem", async () => {
    service.concluidas.mockRejectedValue(new ApiError(500, {}));
    service.sigaa.mockRejectedValue(new ApiError(500, {}));

    const { result } = await renderHook(() => useGradeCurricular(), {
      wrapper: wrapperFor(newClient()),
    });

    await waitFor(() => expect(result.current.grade).toBeDefined());
    expect(result.current.isError).toBe(false);
  });

  it("abre a grade do cache sem rede", async () => {
    onlineManager.setOnline(false);
    const client = newClient();
    client.setQueryData(queryKeys.gradeCurricular("k1"), makeGrade());

    const { result } = await renderHook(() => useGradeCurricular(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(result.current.grade?.disciplinas).toHaveLength(4);
    expect(service.grade).not.toHaveBeenCalled();
  });
});

describe("useMarcarDisciplina", () => {
  it("marca e recarrega concluídas e disciplinas do semestre", async () => {
    service.marcar.mockResolvedValueOnce({ ok: true });
    const client = newClient();
    const invalidate = jest.spyOn(client, "invalidateQueries");

    const { result } = await renderHook(() => useMarcarDisciplina(), {
      wrapper: wrapperFor(client),
    });
    const input = {
      disciplinaIds: ["d-CI003"],
      status: "cursando" as const,
      expectedCursoId: "k1",
      expectedCurriculoId: "cur1",
    };
    await act(() => result.current.mutateAsync(input));

    expect(service.marcar).toHaveBeenCalledWith(input);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.disciplinasConcluidas });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.minhasDisciplinas });
  });

  it("mostra a marcação antes da resposta e desfaz se a API recusar", async () => {
    let reject: (error: Error) => void = () => {};
    service.marcar.mockReturnValueOnce(
      new Promise((_resolve, rejectFn) => {
        reject = rejectFn;
      })
    );
    const { result } = await renderHook(
      () => ({ grade: useGradeCurricular(), marcar: useMarcarDisciplina() }),
      { wrapper: wrapperFor(newClient()) }
    );
    await waitFor(() => expect(result.current.grade.grade).toBeDefined());
    expect(result.current.grade.statusMap.get("d-CI003")?.status).toBe("pendente");

    act(() =>
      result.current.marcar.mutate({
        disciplinaIds: ["d-CI003"],
        status: "concluida",
        expectedCursoId: "k1",
        expectedCurriculoId: "cur1",
      })
    );
    await waitFor(() =>
      expect(result.current.grade.statusMap.get("d-CI003")?.status).toBe("concluida")
    );

    await act(() => reject(new ApiError(400, {})));
    await waitFor(() =>
      expect(result.current.grade.statusMap.get("d-CI003")?.status).toBe("pendente")
    );
    expect(result.current.marcar.isError).toBe(true);
  });
});
