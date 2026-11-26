import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useDadosAcademicos } from "@/hooks/use-dados-academicos";
import { planejadorService } from "@/lib/api/services/planejador";
import { useAuth } from "@/lib/auth/auth-provider";
import { buildAcademicContext } from "@/lib/planejador/planner/academic-context";
import { matchPublicCourse } from "@/lib/planejador/planner/course-match";
import { nextPlanningSemester } from "@/lib/planejador/planner/semester";
import { normalizeCurriculumCode } from "@/lib/planejador/sigaa/curriculum-code";
import type { SigaaAcademicSnapshotPayload } from "@/lib/planejador/types/sigaa-academic";
import { queryKeys } from "@/lib/query/query-keys";

/**
 * Dados do planejador montados como no site: cursos da consulta pública, grade do currículo
 * (do SIGAA, quando conectado), disciplinas concluídas (SIGAA + marcações manuais) e a oferta do
 * curso escolhido no semestre escolhido.
 */
export function usePlanejadorDados(
  cursoEscolhido: string | null,
  semestreEscolhido: string | null
) {
  const { usuario } = useAuth();
  const sigaa = useDadosAcademicos();
  // A API devolve o snapshot completo; o tipo local da tela de dados acadêmicos é só um recorte.
  const snapshot = (sigaa.snapshot?.payload ?? null) as SigaaAcademicSnapshotPayload | null;

  const cursos = useQuery({
    queryKey: queryKeys.planejadorCursos,
    queryFn: planejadorService.cursos,
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });
  const concluidas = useQuery({
    queryKey: queryKeys.planejadorConcluidas,
    queryFn: planejadorService.concluidasManuais,
  });
  const codigoCurriculo = snapshot ? normalizeCurriculumCode(snapshot.curriculum.code) : null;
  const cursoAquario = usuario?.curso.id ?? "";
  const grade = useQuery({
    queryKey: queryKeys.planejadorGrade(cursoAquario, codigoCurriculo),
    queryFn: () => planejadorService.grade(cursoAquario, codigoCurriculo),
    enabled: !!cursoAquario,
    staleTime: 5 * 60 * 1000,
  });

  const academico = useMemo(
    () => buildAcademicContext(grade.data ?? null, snapshot, concluidas.data ?? []),
    [grade.data, snapshot, concluidas.data]
  );
  const cursoIdentificado = useMemo(
    () =>
      matchPublicCourse(cursos.data ?? [], snapshot?.identity.sourceCourse, usuario?.curso.nome),
    [cursos.data, snapshot, usuario?.curso.nome]
  );
  const semestrePadrao = nextPlanningSemester(snapshot?.identity.sourceSemester);
  // Sem escolha explícita, vale o curso identificado e o próximo semestre (depois de ler o SIGAA).
  const cursoId = cursoEscolhido ?? cursoIdentificado?.id ?? null;
  const semestre = semestreEscolhido ?? (sigaa.isPending ? null : semestrePadrao);

  const ofertas = useQuery({
    queryKey: queryKeys.planejadorOfertas(cursoId ?? "", semestre ?? ""),
    queryFn: () => planejadorService.ofertas(cursoId ?? "", semestre ?? ""),
    enabled: !!cursoId && !!semestre,
    staleTime: 2 * 60 * 60 * 1000,
    retry: false,
  });

  return {
    cursoId,
    semestre,
    cursos,
    grade,
    concluidas,
    ofertas,
    sigaa,
    snapshot,
    academico,
    cursoIdentificado,
    semestrePadrao,
    carregandoBase: cursos.isPending || grade.isPending || concluidas.isPending || sigaa.isPending,
  };
}
