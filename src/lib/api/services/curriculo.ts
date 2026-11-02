import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type {
  DisciplinasConcluidas,
  GradeCurricular,
  MarcacaoDisciplina,
  SigaaCurriculo,
  SigaaStatus,
} from "@/types/curriculo";

type AcademicoResponse = {
  snapshot: {
    payload: {
      curriculum: { code: string; components: { code: string; status: SigaaStatus }[] };
    };
  } | null;
};

export type MarcarDisciplinasInput = {
  disciplinaIds: string[];
  status: MarcacaoDisciplina;
  /** Curso e currículo exibidos: o backend recusa a marcação se o curso mudou no meio do caminho. */
  expectedCursoId: string;
  expectedCurriculoId: string;
};

export const curriculoService = {
  grade: (cursoId: string): Promise<GradeCurricular> =>
    api.get<GradeCurricular>(ENDPOINTS.GRADE_CURRICULAR(cursoId), { auth: false }),

  concluidas: (): Promise<DisciplinasConcluidas> =>
    api.get<DisciplinasConcluidas>(ENDPOINTS.USUARIO_DISCIPLINAS_ME),

  async sigaa(): Promise<SigaaCurriculo | null> {
    const { snapshot } = await api.get<AcademicoResponse>(ENDPOINTS.USUARIO_ACADEMICO_ME);
    if (!snapshot) {
      return null;
    }
    const { code, components } = snapshot.payload.curriculum;
    return {
      codigo: code,
      componentes: components.map(item => ({ codigo: item.code, status: item.status })),
    };
  },

  marcar: (input: MarcarDisciplinasInput): Promise<{ ok: true }> =>
    api.post<{ ok: true }>(ENDPOINTS.USUARIO_DISCIPLINAS_MARCAR, input),
};
