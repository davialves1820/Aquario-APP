import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import DisciplinasScreen from "@/app/(tabs)/disciplinas";
import AdicionarTurmaScreen from "@/app/turmas/adicionar";
import HorarioManualScreen from "@/app/turmas/manual";
import { ApiError } from "@/lib/api/api-error";
import { compartilharIcs } from "@/lib/schedule/exportar-ics";
import { makeDisciplina } from "@/test-utils/disciplinas";
import { mockRouter } from "@/test-utils/expo-router-mock";
import { renderWithQuery } from "@/test-utils/render";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";
import type { SaciTurma } from "@/types/saci";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);

const turma = (overrides: Partial<SaciTurma>): SaciTurma => ({
  id: 10,
  codigo: "CI002",
  nome: "Estruturas de Dados",
  turma: "01",
  docente: "Bruno",
  horario: "24M12",
  bloco: "CI",
  sala: "201",
  ...overrides,
});

const calculo = makeDisciplina({ id: "a", disciplinaCodigo: "CI001", horario: "35T23" });

const mockState: {
  disciplinas: DisciplinaSemestre[];
  oferta: { turmas: SaciTurma[]; semestre: string } | undefined;
  ofertaPending: boolean;
  semestre: { dataInicio: string; dataFim: string } | null;
  busca: { id: string; codigo: string; nome: string }[] | undefined;
} = { disciplinas: [], oferta: undefined, ofertaPending: false, semestre: null, busca: undefined };

const mockAdicionar = jest.fn();
const mockRemover = jest.fn();
const mockRefetchOferta = jest.fn();

jest.mock("@/hooks/use-minhas-disciplinas", () => ({
  useMinhasDisciplinas: () => ({
    disciplinas: mockState.disciplinas,
    data: { semestreLetivoId: "s1", disciplinas: mockState.disciplinas },
    isPending: false,
    isError: false,
    error: null,
    isOffline: false,
    lastUpdated: null,
    refetch: jest.fn(),
  }),
}));

jest.mock("@/hooks/use-salas", () => ({
  useSalas: () => ({ a: "CI 106" }),
  useOfertaSaci: () => ({
    data: mockState.oferta,
    sigla: "CI",
    isPending: mockState.ofertaPending,
    fetchStatus: mockState.ofertaPending ? "fetching" : "idle",
    refetch: mockRefetchOferta,
  }),
}));

jest.mock("@/hooks/use-editar-disciplinas", () => ({
  useEditarDisciplinas: () => ({
    adicionar: mockAdicionar,
    remover: mockRemover,
    isSaving: false,
  }),
  useBuscaDisciplinas: () => ({
    data: mockState.busca,
    isFetching: false,
    isError: false,
    error: null,
  }),
}));

jest.mock("@/hooks/use-calendario-academico", () => ({
  useCalendarioAcademico: () => ({ semestre: mockState.semestre }),
}));

jest.mock("@/lib/schedule/exportar-ics", () => ({ compartilharIcs: jest.fn() }));

/** Responde ao diálogo tocando no botão com o texto dado. */
function answerAlert(buttonText: string) {
  jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    buttons?.find(button => button.text === buttonText)?.onPress?.();
  });
}

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  mockState.disciplinas = [calculo];
  mockState.oferta = {
    semestre: "2026.2",
    turmas: [turma({}), turma({ id: 11, codigo: "CI003", nome: "Redes", horario: "3T3" })],
  };
  mockState.ofertaPending = false;
  mockState.semestre = { dataInicio: "2026-08-10T03:00:00Z", dataFim: "2026-12-18T03:00:00Z" };
  mockState.busca = undefined;
  mockAdicionar.mockResolvedValue({ semestreLetivoId: "s1", disciplinas: [] });
  mockRemover.mockResolvedValue({ semestreLetivoId: "s1", disciplinas: [] });
});

describe("AdicionarTurmaScreen", () => {
  it("lista a oferta com horário, sala e conflitos", async () => {
    await renderWithQuery(<AdicionarTurmaScreen />);

    expect(screen.getByText("2 turmas")).toBeTruthy();
    expect(screen.getByText("Seg e Qua, 07:00–09:00 · CI 201")).toBeTruthy();
    expect(screen.getByText("Conflito de horário com Cálculo I.")).toBeTruthy();
  });

  it("filtra pela busca", async () => {
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.changeText(screen.getByLabelText("Buscar turma"), "redes");

    expect(screen.getByText("1 turma")).toBeTruthy();
    expect(screen.queryByText("Estruturas de Dados")).toBeNull();
  });

  it("adiciona uma turma com os dados da oferta", async () => {
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Adicionar Estruturas de Dados, turma 01" })
    );

    expect(mockAdicionar).toHaveBeenCalledWith({
      codigoDisciplina: "CI002",
      turma: "01",
      docente: "Bruno",
      horario: "24M12",
      codigoPaas: 10,
    });
    expect(await screen.findByText("Estruturas de Dados adicionada à sua grade.")).toBeTruthy();
  });

  it("pede confirmação quando há conflito e respeita o cancelamento", async () => {
    answerAlert("Cancelar");
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Adicionar Redes, turma 01" }));

    expect(Alert.alert).toHaveBeenCalled();
    expect(mockAdicionar).not.toHaveBeenCalled();
  });

  it("adiciona mesmo com conflito quando o estudante confirma", async () => {
    answerAlert("Adicionar");
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Adicionar Redes, turma 01" }));

    await waitFor(() => expect(mockAdicionar).toHaveBeenCalled());
  });

  it("avisa quando a disciplina não está cadastrada no Aquário", async () => {
    mockAdicionar.mockResolvedValueOnce({
      semestreLetivoId: "s1",
      disciplinas: [],
      skippedCodigos: ["CI002"],
    });
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Adicionar Estruturas de Dados, turma 01" })
    );

    expect(await screen.findByText(/ainda não está cadastrada no Aquário/)).toBeTruthy();
  });

  it("mostra o erro ao salvar sem conexão", async () => {
    mockAdicionar.mockRejectedValueOnce(
      new ApiError(0, { code: "NETWORK_ERROR", message: "Sem conexão com o servidor." })
    );
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Adicionar Estruturas de Dados, turma 01" })
    );

    expect(await screen.findByText("Sem conexão com o servidor.")).toBeTruthy();
  });

  it("indica turma já adicionada e oferece a troca de turma", async () => {
    mockState.disciplinas = [makeDisciplina({ id: "x", disciplinaCodigo: "CI002", turma: "02" })];
    mockState.oferta = {
      semestre: "2026.2",
      turmas: [turma({}), turma({ id: 12, turma: "02" })],
    };
    await renderWithQuery(<AdicionarTurmaScreen />);

    expect(
      screen.getByRole("button", { name: "Adicionada Estruturas de Dados, turma 02" })
    ).toBeTruthy();
    expect(screen.getByText("Trocar para esta turma")).toBeTruthy();
  });

  it("oferece tentar de novo e o cadastro manual sem a oferta", async () => {
    mockState.oferta = undefined;
    await renderWithQuery(<AdicionarTurmaScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cadastrar horário manualmente" }));

    expect(mockRefetchOferta).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith("/turmas/manual");
  });

  it("mostra o carregamento da oferta", async () => {
    mockState.oferta = undefined;
    mockState.ofertaPending = true;
    await renderWithQuery(<AdicionarTurmaScreen />);

    expect(screen.getByText("Carregando oferta de turmas...")).toBeTruthy();
  });
});

describe("HorarioManualScreen", () => {
  it("escolhe a disciplina, valida o horário e salva", async () => {
    mockState.busca = [{ id: "d9", codigo: "MAT001", nome: "Álgebra Linear" }];
    await renderWithQuery(<HorarioManualScreen />);

    await fireEvent.changeText(screen.getByLabelText("Disciplina"), "alg");
    await fireEvent.press(screen.getByRole("button", { name: "Álgebra Linear, MAT001" }));
    await fireEvent.changeText(screen.getByLabelText("Horário (código do SIGAA)"), "xyz");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar na minha grade" }));
    expect(screen.getByText(/Código de horário inválido/)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText("Horário (código do SIGAA)"), "2n12");
    await fireEvent.changeText(screen.getByLabelText("Turma (opcional)"), "05");
    expect(screen.getByText("Seg, 19:00–20:40")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Salvar na minha grade" }));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(mockAdicionar).toHaveBeenCalledWith({
      codigoDisciplina: "MAT001",
      turma: "05",
      docente: null,
      horario: "2N12",
    });
  });

  it("exige a disciplina antes de salvar", async () => {
    await renderWithQuery(<HorarioManualScreen />);

    await fireEvent.changeText(screen.getByLabelText("Horário (código do SIGAA)"), "3T2");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar na minha grade" }));

    expect(screen.getByText("Escolha a disciplina.")).toBeTruthy();
    expect(mockAdicionar).not.toHaveBeenCalled();
  });

  it("mostra conflito com a grade depois de escolher a disciplina", async () => {
    mockState.busca = [{ id: "d9", codigo: "MAT001", nome: "Álgebra Linear" }];
    await renderWithQuery(<HorarioManualScreen />);

    await fireEvent.changeText(screen.getByLabelText("Disciplina"), "alg");
    await fireEvent.press(screen.getByRole("button", { name: "Álgebra Linear, MAT001" }));
    await fireEvent.changeText(screen.getByLabelText("Horário (código do SIGAA)"), "3T2");

    expect(screen.getByText("Conflito de horário com Cálculo I.")).toBeTruthy();
  });
});

describe("DisciplinasScreen", () => {
  it("leva à tela de adicionar disciplina", async () => {
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Adicionar disciplina" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/turmas/adicionar");
  });

  it("remove uma disciplina depois da confirmação", async () => {
    answerAlert("Remover");
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Remover Cálculo I" }));

    expect(mockRemover).toHaveBeenCalledWith("a");
    expect(await screen.findByText("Cálculo I removida.")).toBeTruthy();
  });

  it("mostra o erro se a remoção falhar", async () => {
    answerAlert("Remover");
    mockRemover.mockRejectedValueOnce(new ApiError(500, { message: "Erro no servidor" }));
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Remover Cálculo I" }));

    expect(await screen.findByText("Erro no servidor")).toBeTruthy();
  });

  it("exporta o horário para a agenda com a sala", async () => {
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Exportar para agenda" }));

    await waitFor(() => expect(compartilharIcs).toHaveBeenCalled());
    const ics = jest.mocked(compartilharIcs).mock.calls[0]?.[0] ?? "";
    expect(ics).toContain("SUMMARY:Cálculo I");
    expect(ics).toContain("LOCATION:CI 106");
  });

  it("avisa quando as datas do semestre não carregaram", async () => {
    mockState.semestre = null;
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Exportar para agenda" }));

    expect(screen.getByText(/As datas do semestre ainda não carregaram/)).toBeTruthy();
    expect(compartilharIcs).not.toHaveBeenCalled();
  });

  it("mostra o erro do compartilhamento", async () => {
    jest
      .mocked(compartilharIcs)
      .mockRejectedValueOnce(new Error("Compartilhamento indisponível neste aparelho."));
    await renderWithQuery(<DisciplinasScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Exportar para agenda" }));

    expect(await screen.findByText("Compartilhamento indisponível neste aparelho.")).toBeTruthy();
  });

  it("não oferece exportar sem horários", async () => {
    mockState.disciplinas = [];
    await renderWithQuery(<DisciplinasScreen />);

    expect(screen.queryByRole("button", { name: "Exportar para agenda" })).toBeNull();
  });
});
