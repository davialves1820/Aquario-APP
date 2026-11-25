import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type {
  DisciplinaBusca,
  DisciplinaSemestre,
  SalvarDisciplinaInput,
  SalvarDisciplinasResponse,
  SemestreDisciplinas,
} from "@/types/minhas-disciplinas";

/** Converte um registro salvo de volta no formato de envio, para regravar a lista inteira. */
export function toSalvarInput(disciplina: DisciplinaSemestre): SalvarDisciplinaInput {
  return {
    codigoDisciplina: disciplina.disciplinaCodigo,
    turma: disciplina.turma,
    docente: disciplina.docente,
    horario: disciplina.horario,
    codigoPaas: disciplina.codigoPaas,
  };
}

export const minhasDisciplinasService = {
  /** Disciplinas (com turma, docente e horário) do semestre letivo ativo. */
  doSemestreAtivo: (): Promise<SemestreDisciplinas> =>
    api.get<SemestreDisciplinas>(ENDPOINTS.USUARIO_SEMESTRE_DISCIPLINAS("ativo")),

  /** Substitui todas as disciplinas do semestre ativo (mesmo contrato do site). */
  salvarSemestreAtivo: (disciplinas: SalvarDisciplinaInput[]): Promise<SalvarDisciplinasResponse> =>
    api.put<SalvarDisciplinasResponse>(ENDPOINTS.USUARIO_SEMESTRE_DISCIPLINAS("ativo"), {
      disciplinas,
    }),

  /** Busca disciplinas cadastradas por código ou nome (rota pública, mínimo de 2 caracteres). */
  buscarDisciplinas: async (query: string): Promise<DisciplinaBusca[]> => {
    const { disciplinas } = await api.get<{ disciplinas: DisciplinaBusca[] }>(
      ENDPOINTS.DISCIPLINAS_SEARCH(query),
      { auth: false }
    );
    return disciplinas;
  },
};
