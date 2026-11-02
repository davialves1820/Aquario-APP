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
const mockState = {
  statusMap: buildStatusMap(mockGrade.disciplinas, ["d-CI001"], [], null),
  byCodigo: indexByCodigo(mockGrade.disciplinas),
};

jest.mock("@/hooks/use-grade-curricular", () => ({
  useGradeCurricular: () => ({
    grade: mockGrade,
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

describe("DisciplinaScreen", () => {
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
