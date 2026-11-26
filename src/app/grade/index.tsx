import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DisciplinaRow } from "@/components/curriculo/disciplina-row";
import { ProgressoCurso } from "@/components/curriculo/progresso-curso";
import { StatusFilter, type FiltroStatus } from "@/components/curriculo/status-filter";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useCursosComGrade } from "@/hooks/use-academico";
import { useGradeCurricular } from "@/hooks/use-grade-curricular";
import { getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/auth-provider";
import {
  filterDisciplinas,
  getEstado,
  getProgresso,
  groupByPeriodo,
  type EstadoDisciplina,
} from "@/lib/curriculo/status";

export default function GradeCurricularScreen() {
  const { curso } = useLocalSearchParams<{ curso?: string }>();
  const { usuario } = useAuth();
  const [cursoSelecionado, setCursoSelecionado] = useState<string | undefined>(curso);
  const cursos = useCursosComGrade();
  const {
    grade,
    cursoId,
    isProprioCurso,
    statusMap,
    byCodigo,
    curriculoSigaaDivergente,
    isPending,
    isError,
    error,
    refetch,
    isOffline,
    lastUpdated,
  } = useGradeCurricular(cursoSelecionado);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroStatus>("todas");

  const estados = useMemo(() => {
    const map = new Map<string, EstadoDisciplina>();
    for (const disciplina of grade?.disciplinas ?? []) {
      map.set(disciplina.disciplinaId, getEstado(disciplina, byCodigo, statusMap));
    }
    return map;
  }, [grade, byCodigo, statusMap]);

  const sections = useMemo(() => {
    const encontradas = filterDisciplinas(grade?.disciplinas ?? [], busca).filter(
      item => filtro === "todas" || estados.get(item.disciplinaId) === filtro
    );
    return groupByPeriodo(encontradas);
  }, [grade, busca, filtro, estados]);

  const progresso = useMemo(
    () => getProgresso(grade?.disciplinas ?? [], statusMap),
    [grade, statusMap]
  );

  const opcoesCurso = useMemo(() => {
    const lista = (cursos.data ?? []).map(item => ({ value: item.id, label: item.nome }));
    // O curso do usuário fica sempre disponível, mesmo que a lista falhe ou não o inclua.
    if (usuario && !lista.some(item => item.value === usuario.curso.id)) {
      lista.unshift({ value: usuario.curso.id, label: usuario.curso.nome });
    }
    return lista.map(item =>
      item.value === usuario?.curso.id ? { ...item, label: `${item.label} (seu curso)` } : item
    );
  }, [cursos.data, usuario]);

  return (
    <Screen edges={[]}>
      <OfflineNotice isOffline={isOffline} lastUpdated={lastUpdated} />

      {opcoesCurso.length > 1 ? (
        <SelectField
          label="Curso"
          value={cursoId}
          options={opcoesCurso}
          onChange={value => {
            setCursoSelecionado(value);
            setBusca("");
            setFiltro("todas");
          }}
        />
      ) : null}

      {isPending ? <ThemedText themeColor="textSecondary">Carregando grade...</ThemedText> : null}

      {isError && !grade ? (
        <>
          <FormMessage
            type="error"
            message={getErrorMessage(
              error,
              isProprioCurso
                ? "Não foi possível carregar a grade do seu curso."
                : "Não foi possível carregar a grade deste curso."
            )}
          />
          <Button title="Tentar novamente" onPress={() => void refetch()} />
        </>
      ) : null}

      {grade ? (
        <>
          <View style={styles.header}>
            <ThemedText type="subtitle">{grade.cursoNome}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Currículo {grade.curriculoCodigo}
            </ThemedText>
          </View>
          <ProgressoCurso {...progresso} />

          {!isProprioCurso ? (
            <ThemedText type="small" themeColor="textSecondary">
              Grade de outro curso. Os status cruzam as disciplinas que você já cursou ou está
              cursando; para marcar disciplinas, volte para a grade do seu curso.
            </ThemedText>
          ) : null}

          {curriculoSigaaDivergente ? (
            <ThemedText type="small" themeColor="textSecondary">
              Seu SIGAA usa o currículo {curriculoSigaaDivergente}; esta é a grade ativa do curso,
              então alguns status podem não aparecer.
            </ThemedText>
          ) : null}

          <TextField
            label="Buscar disciplina"
            placeholder="Nome ou código"
            value={busca}
            onChangeText={setBusca}
            autoCorrect={false}
            returnKeyType="search"
          />
          <StatusFilter selected={filtro} onSelect={setFiltro} />

          {sections.length === 0 ? (
            <ThemedText themeColor="textSecondary">Nenhuma disciplina encontrada.</ThemedText>
          ) : null}

          {sections.map(section => (
            <View key={section.periodo} style={styles.section}>
              <ThemedText type="smallBold" accessibilityRole="header">
                {section.title}
              </ThemedText>
              {section.data.map(disciplina => (
                <DisciplinaRow
                  key={disciplina.id}
                  disciplina={disciplina}
                  estado={estados.get(disciplina.disciplinaId) ?? "bloqueada"}
                  onPress={() =>
                    router.push({
                      pathname: "/grade/[codigo]",
                      params: isProprioCurso
                        ? { codigo: disciplina.codigo }
                        : { codigo: disciplina.codigo, curso: cursoId },
                    })
                  }
                />
              ))}
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.one },
  section: { gap: Spacing.two },
});
