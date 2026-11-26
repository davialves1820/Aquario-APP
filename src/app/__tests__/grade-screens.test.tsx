import { fireEvent, screen } from "@testing-library/react-native";

import DisciplinaScreen from "@/app/grade/[codigo]";
import GradeCurricularScreen from "@/app/grade/index";
import { buildStatusMap, indexByCodigo } from "@/lib/curriculo/status";
import { makeGrade } from "@/test-utils/curriculo";
import { mockRouter, mockSearchParams } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => ({
  ...require("@/test-utils/expo-router-mock").expoRouterMock,
  Stack: { Screen: () => null },
}));

const mockGrade = makeGrade();
const mockMutate = jest.fn();
const mockUseGrade = jest.fn();
const mockState = {
  statusMap: buildStatusMap(mockGrade.disciplinas, ["d-CI001"], [], null),
  byCodigo: indexByCodigo(mockGrade.disciplinas),
  cursos: [
    { id: "k1", nome: "Ciência da Computação", centroId: "c1" },
    { id: "k2", nome: "Engenharia da Computação", centroId: "c1" },
  ],
};

jest.mock("@/lib/auth/auth-provider", () => ({
  useAuth: () => ({ usuario: { curso: { id: "k1", nome: "Ciência da Computação" } } }),
}));
jest.mock("@/hooks/use-academico", () => ({
  useCursosComGrade: () => ({ data: mockState.cursos }),
}));
jest.mock("@/hooks/use-grade-curricular", () => ({
  useGradeCurricular: (curso?: string) => ({
    ...mockUseGrade(curso),
    grade:
      curso && curso !== "k1"
        ? { ...mockGrade, cursoId: curso, cursoNome: "Engenharia da Computação" }
        : mockGrade,
    cursoId: curso || "k1",
    isProprioCurso: !curso || curso === "k1",
    statusMap: mockState.statusMap,
    byCodigo: mockState.byCodigo,
    curriculoSigaaDivergente: null,
    isPending: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    isOffline: false,
    lastUpdated: null,
  }),
  useMarcarDisciplina: () => ({ mutate: mockMutate, isPending: false, isError: false }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams.current = {};
  mockState.statusMap = buildStatusMap(mockGrade.disciplinas, ["d-CI001"], [], null);
});

describe("GradeCurricularScreen", () => {
  it("mostra o progresso e as disciplinas por período", async () => {
    await renderWithQuery(<GradeCurricularScreen />);

    expect(screen.getByText("33% concluído · 1 de 3 obrigatórias")).toBeTruthy();
    expect(screen.getByText("Optativas e sem período")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Cálculo II, CI002, Disponível/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Cálculo III, CI003, Bloqueada/ })).toBeTruthy();
  });

  it("filtra por estado e busca", async () => {
    await renderWithQuery(<GradeCurricularScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Mostrar concluídas" }));
    expect(screen.queryByText("Cálculo II")).toBeNull();
    expect(screen.getByText("Cálculo I")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Mostrar bloqueadas" }));
    expect(screen.getByText("Cálculo III")).toBeTruthy();
    expect(screen.queryByText("Cálculo II")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Mostrar todas" }));
    await fireEvent.changeText(screen.getByLabelText("Buscar disciplina"), "inexistente");
    expect(screen.getByText("Nenhuma disciplina encontrada.")).toBeTruthy();
  });

  it("abre o detalhe da disciplina", async () => {
    await renderWithQuery(<GradeCurricularScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /Cálculo III/ }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/grade/[codigo]",
      params: { codigo: "CI003" },
    });
  });
});

describe("GradeCurricularScreen: outros cursos", () => {
  it("começa no curso do usuário e troca para outro curso", async () => {
    await renderWithQuery(<GradeCurricularScreen />);

    expect(mockUseGrade).toHaveBeenLastCalledWith(undefined);
    await fireEvent.press(
      screen.getByRole("button", { name: "Curso: Ciência da Computação (seu curso)" })
    );
    await fireEvent.press(screen.getByText("Engenharia da Computação"));

    expect(mockUseGrade).toHaveBeenLastCalledWith("k2");
    expect(screen.getByText(/Grade de outro curso/)).toBeTruthy();
  });

  it("abre o detalhe levando o curso escolhido", async () => {
    mockSearchParams.current = { curso: "k2" };
    await renderWithQuery(<GradeCurricularScreen />);

    await fireEvent.press(screen.getByRole("button", { name: /Cálculo III/ }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/grade/[codigo]",
      params: { codigo: "CI003", curso: "k2" },
    });
  });

  it("mantém o curso do usuário no seletor mesmo sem a lista de cursos", async () => {
    const cursos = mockState.cursos;
    mockState.cursos = [{ id: "k2", nome: "Engenharia da Computação", centroId: "c1" }];
    try {
      await renderWithQuery(<GradeCurricularScreen />);
      await fireEvent.press(
        screen.getByRole("button", { name: "Curso: Ciência da Computação (seu curso)" })
      );
      expect(screen.getByText("Engenharia da Computação")).toBeTruthy();
    } finally {
      mockState.cursos = cursos;
    }
  });
});

describe("DisciplinaScreen", () => {
  it("em outro curso, mostra a disciplina sem os botões de marcação", async () => {
    mockSearchParams.current = { codigo: "CI002", curso: "k2" };
    await renderWithQuery(<DisciplinaScreen />);

    expect(mockUseGrade).toHaveBeenLastCalledWith("k2");
    expect(screen.queryByRole("button", { name: "Marcar como cursando" })).toBeNull();
    expect(screen.getByText(/grade de outro curso \(Engenharia da Computação\)/)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: /Cálculo III/ }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: "/grade/[codigo]",
      params: { codigo: "CI003", curso: "k2" },
    });
  });

  it("avisa quando a disciplina não está na grade de outro curso", async () => {
    mockSearchParams.current = { codigo: "XX000", curso: "k2" };
    await renderWithQuery(<DisciplinaScreen />);

    expect(screen.getByText("Disciplina não encontrada na grade deste curso.")).toBeTruthy();
  });

  it("mostra pré-requisitos e dependentes", async () => {
    mockSearchParams.current = { codigo: "CI002" };
    await renderWithQuery(<DisciplinaScreen />);

    expect(screen.getByText("Pré-requisitos")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Cálculo I, CI001, Concluída/ })).toBeTruthy();
    expect(screen.getByText("Desbloqueia")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Cálculo III, CI003, Bloqueada/ })).toBeTruthy();
  });

  it("marca a disciplina com curso e currículo da grade", async () => {
    mockSearchParams.current = { codigo: "CI002" };
    await renderWithQuery(<DisciplinaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Marcar como cursando" }));

    expect(mockMutate).toHaveBeenCalledWith({
      disciplinaIds: ["d-CI002"],
      status: "cursando",
      expectedCursoId: "k1",
      expectedCurriculoId: "cur1",
    });
  });

  it("só permite remover marcações manuais", async () => {
    mockSearchParams.current = { codigo: "CI001" };
    await renderWithQuery(<DisciplinaScreen />);

    expect(screen.queryByRole("button", { name: "Marcar como concluída" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Remover marcação" }));
    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({ status: "none" }));
  });

  it("avisa quando a disciplina não está na grade", async () => {
    mockSearchParams.current = { codigo: "XX000" };
    await renderWithQuery(<DisciplinaScreen />);

    expect(screen.getByText("Disciplina não encontrada na grade do seu curso.")).toBeTruthy();
  });
});
