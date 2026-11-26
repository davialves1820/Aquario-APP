import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import PlanejadorScreen from "@/app/planejador/index";
import { ApiError } from "@/lib/api/api-error";
import type { PlannerGoal, PlannerOffer } from "@/lib/planejador/planner/types";
import { makeGoal, makeOffer } from "@/test-utils/planejador";
import { renderWithQuery } from "@/test-utils/render";

jest.mock("expo-router", () => require("@/test-utils/expo-router-mock").expoRouterMock);

type Estado = {
  goals: PlannerGoal[];
  offers: PlannerOffer[] | undefined;
  cursosErro: unknown;
  ofertasErro: unknown;
  semestreLetivo: string | null;
  cursoId: string | null;
};

const mockEstado: Estado = {
  goals: [],
  offers: undefined,
  cursosErro: null,
  ofertasErro: null,
  semestreLetivo: "2026.2",
  cursoId: "1626669",
};
const mockRefetchOfertas = jest.fn();
const mockAdicionarVarias = jest.fn();

jest.mock("@/hooks/use-planejador", () => ({
  usePlanejadorDados: () => ({
    cursoId: mockEstado.cursoId,
    semestre: "2026.2",
    cursos: {
      data: [
        {
          id: "1626669",
          name: "CIÊNCIA DA COMPUTAÇÃO",
          campus: "João Pessoa",
          modality: "Presencial",
        },
      ],
      isPending: false,
      isError: !!mockEstado.cursosErro,
      error: mockEstado.cursosErro,
    },
    ofertas: {
      data: mockEstado.offers ? { offers: mockEstado.offers } : undefined,
      isFetching: false,
      isError: !!mockEstado.ofertasErro,
      error: mockEstado.ofertasErro,
      refetch: mockRefetchOfertas,
    },
    sigaa: { conectado: false, isPending: false },
    snapshot: null,
    academico: {
      goals: mockEstado.goals,
      completedCodes: [],
      enrolledCodes: [],
      curriculumMatched: true,
    },
    cursoIdentificado: null,
    semestrePadrao: "2027.1",
    carregandoBase: false,
  }),
}));

jest.mock("@/hooks/use-calendario-academico", () => ({
  useCalendarioAcademico: () => ({
    semestre: mockEstado.semestreLetivo ? { nome: mockEstado.semestreLetivo } : null,
  }),
}));

jest.mock("@/hooks/use-editar-disciplinas", () => ({
  useEditarDisciplinas: () => ({ adicionarVarias: mockAdicionarVarias, isSaving: false }),
}));

const calculo = makeGoal({ code: "CI001", name: "Cálculo I", workload: 90 });
const algebra = makeGoal({ code: "CI002", name: "Álgebra Linear", workload: 90 });
const redes = makeGoal({
  code: "CI009",
  name: "Redes",
  period: 5,
  prerequisite: { kind: "code", code: "CI008" },
});

async function calcular() {
  await fireEvent.press(screen.getByRole("button", { name: "Calcular combinações" }));
}

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  Object.assign(mockEstado, {
    goals: [calculo, algebra, redes],
    offers: [
      makeOffer({ code: "CI001", schedule: "24M12" }),
      makeOffer({ code: "CI002", schedule: "35T23", teacher: "Bruno" }),
      makeOffer({ code: "CI009", schedule: "6M12" }),
    ],
    cursosErro: null,
    ofertasErro: null,
    semestreLetivo: "2026.2",
    cursoId: "1626669",
  });
  mockAdicionarVarias.mockResolvedValue({ semestreLetivoId: "s1", disciplinas: [] });
});

describe("PlanejadorScreen", () => {
  it("lista só as disciplinas que podem ser cursadas", async () => {
    await renderWithQuery(<PlanejadorScreen />);

    expect(
      screen.getByText("3 turmas ofertadas · 2 disciplinas que você pode cursar")
    ).toBeTruthy();
    expect(screen.getByText("Cálculo I")).toBeTruthy();
    expect(screen.queryByText("Redes")).toBeNull();
  });

  it("calcula combinações com o solver e mostra a melhor opção", async () => {
    await renderWithQuery(<PlanejadorScreen />);

    await fireEvent.press(screen.getByText("0 h"));
    await calcular();

    expect(await screen.findByText("Opção 1")).toBeTruthy();
    expect(screen.getByText("2 disciplinas · 180 h · 4 dias · sem janelas")).toBeTruthy();
    expect(screen.getAllByText("Ter e Qui, 14:00–16:00").length).toBeGreaterThan(0);
    expect(screen.getByText("Por que algumas ficaram de fora")).toBeTruthy();
  });

  it("respeita os turnos indisponíveis e a exclusão", async () => {
    await renderWithQuery(<PlanejadorScreen />);

    await fireEvent.press(screen.getByText("0 h"));
    await fireEvent.press(screen.getByLabelText("Seg à manhã: disponível"));
    await calcular();

    expect(await screen.findByText(/1 disciplina · 90 h/)).toBeTruthy();
    expect(screen.queryByText("Seg e Qua, 07:00–09:00")).toBeNull();
  });

  it("explica quando não há combinação", async () => {
    await renderWithQuery(<PlanejadorScreen />);

    // Carga mínima padrão (180 h) com uma disciplina só não fecha nenhuma opção.
    const [, excluirAlgebra] = screen.getAllByText("Excluir");
    await fireEvent.press(excluirAlgebra!);
    await calcular();

    expect(await screen.findByText("Nenhuma combinação")).toBeTruthy();
  });

  it("salva a opção em Minhas Disciplinas no semestre letivo atual", async () => {
    jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find(button => button.text === "Usar")?.onPress?.();
    });
    await renderWithQuery(<PlanejadorScreen />);
    await fireEvent.press(screen.getByText("0 h"));
    await calcular();

    await fireEvent.press(
      await screen.findByRole("button", { name: "Usar a opção 1 em Minhas Disciplinas" })
    );

    await waitFor(() => expect(mockAdicionarVarias).toHaveBeenCalled());
    expect(mockAdicionarVarias.mock.calls[0]?.[0]).toEqual(
      expect.arrayContaining([
        { codigoDisciplina: "CI001", turma: "01", docente: "Ana Souza", horario: "24M12" },
      ])
    );
    expect(await screen.findByText("Turmas salvas em Minhas Disciplinas.")).toBeTruthy();
  });

  it("avisa disciplinas não cadastradas e erros ao salvar", async () => {
    jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find(button => button.text === "Usar")?.onPress?.();
    });
    mockAdicionarVarias
      .mockResolvedValueOnce({ semestreLetivoId: "s1", disciplinas: [], skippedCodigos: ["CI002"] })
      .mockRejectedValueOnce(new ApiError(0, { message: "Sem conexão com o servidor." }));
    await renderWithQuery(<PlanejadorScreen />);
    await fireEvent.press(screen.getByText("0 h"));
    await calcular();
    const usar = await screen.findByRole("button", {
      name: "Usar a opção 1 em Minhas Disciplinas",
    });

    await fireEvent.press(usar);
    expect(await screen.findByText(/CI002 não está cadastrada/)).toBeTruthy();
    await fireEvent.press(usar);
    expect(await screen.findByText("Sem conexão com o servidor.")).toBeTruthy();
  });

  it("não oferece salvar quando o semestre planejado não é o letivo", async () => {
    mockEstado.semestreLetivo = "2026.1";
    await renderWithQuery(<PlanejadorScreen />);
    await fireEvent.press(screen.getByText("0 h"));
    await calcular();

    expect(await screen.findByText("Opção 1")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Usar a opção/ })).toBeNull();
    expect(screen.getByText(/planeje o semestre letivo atual \(2026.1\)/)).toBeTruthy();
  });

  it("pede o curso antes de calcular", async () => {
    mockEstado.cursoId = null;
    await renderWithQuery(<PlanejadorScreen />);

    await calcular();

    expect(screen.getByText("Escolha o curso e o semestre.")).toBeTruthy();
  });

  it("mostra o erro da oferta e permite tentar de novo", async () => {
    mockEstado.offers = undefined;
    mockEstado.ofertasErro = new ApiError(502, {
      message: "Não foi possível consultar a oferta do SIGAA.",
    });
    await renderWithQuery(<PlanejadorScreen />);

    expect(screen.getByText("Não foi possível consultar a oferta do SIGAA.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(mockRefetchOfertas).toHaveBeenCalled();
  });

  it("avisa semestre sem turmas publicadas", async () => {
    mockEstado.offers = [];
    await renderWithQuery(<PlanejadorScreen />);

    expect(screen.getByText("Nenhuma turma publicada para 2026.2 ainda.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Calcular combinações" })).toBeNull();
  });

  it("explica quando o servidor ainda não tem o planejador", async () => {
    mockEstado.cursosErro = new ApiError(404, {});
    await renderWithQuery(<PlanejadorScreen />);

    expect(screen.getByText("Planejador ainda não disponível")).toBeTruthy();
  });

  it("filtra a lista de prioridades", async () => {
    await renderWithQuery(<PlanejadorScreen />);

    await fireEvent.changeText(screen.getByLabelText("Filtrar disciplinas"), "álgebra");

    expect(screen.queryByText("Cálculo I")).toBeNull();
    expect(screen.getByText("Álgebra Linear")).toBeTruthy();
  });
});
