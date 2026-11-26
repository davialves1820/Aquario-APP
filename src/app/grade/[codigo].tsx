import { router, Stack, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { DisciplinaRow } from "@/components/curriculo/disciplina-row";
import { StatusBadge } from "@/components/curriculo/status-badge";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useGradeCurricular, useMarcarDisciplina } from "@/hooks/use-grade-curricular";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  getDependentes,
  getPreRequisitos,
  getEstado,
  normalizeCodigo,
  periodoLabel,
} from "@/lib/curriculo/status";
import type { GradeDisciplina, MarcacaoDisciplina, StatusDisciplina } from "@/types/curriculo";

const NATUREZA_LABEL: Record<GradeDisciplina["natureza"], string> = {
  OBRIGATORIA: "Obrigatória",
  OPTATIVA: "Optativa",
  COMPLEMENTAR_FLEXIVA: "Complementar flexiva",
};

function cargaHoraria(disciplina: GradeDisciplina): string | null {
  if (!disciplina.cargaHorariaTotal) {
    return null;
  }
  const partes = [
    disciplina.cargaHorariaTeoria ? `${disciplina.cargaHorariaTeoria}h teórica` : null,
    disciplina.cargaHorariaPratica ? `${disciplina.cargaHorariaPratica}h prática` : null,
  ].filter(Boolean);
  return `${disciplina.cargaHorariaTotal}h${partes.length ? ` (${partes.join(", ")})` : ""}`;
}

export default function DisciplinaScreen() {
  const { codigo = "", curso } = useLocalSearchParams<{ codigo: string; curso?: string }>();
  const { grade, statusMap, byCodigo, isPending, isProprioCurso } = useGradeCurricular(curso);
  const marcar = useMarcarDisciplina();
  const disciplina = byCodigo.get(normalizeCodigo(codigo));

  if (!disciplina || !grade) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">
          {isPending
            ? "Carregando..."
            : isProprioCurso
              ? "Disciplina não encontrada na grade do seu curso."
              : "Disciplina não encontrada na grade deste curso."}
        </ThemedText>
      </Screen>
    );
  }

  const info = statusMap.get(disciplina.disciplinaId);
  const status: StatusDisciplina = info?.status ?? "pendente";
  const estado = getEstado(disciplina, byCodigo, statusMap);
  const preRequisitos = getPreRequisitos(disciplina, byCodigo, statusMap);
  const dependentes = getDependentes(disciplina, grade.disciplinas);
  const carga = cargaHoraria(disciplina);
  const abrir = (item: GradeDisciplina) =>
    router.push({
      pathname: "/grade/[codigo]",
      params: isProprioCurso
        ? { codigo: item.codigo }
        : { codigo: item.codigo, curso: grade.cursoId },
    });
  const marcarComo = (marcacao: MarcacaoDisciplina) =>
    marcar.mutate({
      disciplinaIds: [disciplina.disciplinaId],
      status: marcacao,
      expectedCursoId: grade.cursoId,
      expectedCurriculoId: grade.curriculoId,
    });

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: disciplina.codigo }} />

      <View style={styles.block}>
        <ThemedText type="subtitle">{disciplina.nome}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {disciplina.codigo} · {periodoLabel(disciplina.periodo)} ·{" "}
          {NATUREZA_LABEL[disciplina.natureza]}
        </ThemedText>
        <StatusBadge estado={estado} />
        {info?.origem === "sigaa" ? (
          <ThemedText type="small" themeColor="textSecondary">
            Status importado do SIGAA, que tem prioridade sobre a marcação manual.
          </ThemedText>
        ) : null}
      </View>

      {carga || disciplina.departamento || disciplina.modalidade ? (
        <View style={styles.block}>
          {carga ? <ThemedText type="small">Carga horária: {carga}</ThemedText> : null}
          {disciplina.departamento ? (
            <ThemedText type="small">Departamento: {disciplina.departamento}</ThemedText>
          ) : null}
          {disciplina.modalidade ? (
            <ThemedText type="small">Modalidade: {disciplina.modalidade}</ThemedText>
          ) : null}
        </View>
      ) : null}

      <View style={styles.block}>
        <ThemedText type="smallBold" accessibilityRole="header">
          Pré-requisitos
        </ThemedText>
        {preRequisitos.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nenhum pré-requisito.
          </ThemedText>
        ) : null}
        {preRequisitos.map(item =>
          item.disciplina ? (
            <DisciplinaRow
              key={item.codigo}
              disciplina={item.disciplina}
              estado={getEstado(item.disciplina, byCodigo, statusMap)}
              onPress={() => item.disciplina && abrir(item.disciplina)}
            />
          ) : (
            <ThemedText key={item.codigo} type="small" themeColor="textSecondary">
              {item.codigo} (fora desta grade)
            </ThemedText>
          )
        )}
      </View>

      {dependentes.length > 0 ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Desbloqueia
          </ThemedText>
          {dependentes.map(item => (
            <DisciplinaRow
              key={item.id}
              disciplina={item}
              estado={getEstado(item, byCodigo, statusMap)}
              onPress={() => abrir(item)}
            />
          ))}
        </View>
      ) : null}

      {disciplina.equivalencias.length > 0 ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Equivalências
          </ThemedText>
          <ThemedText type="small">{disciplina.equivalencias.join(", ")}</ThemedText>
        </View>
      ) : null}

      {disciplina.ementa ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Ementa
          </ThemedText>
          <ThemedText type="small">{disciplina.ementa}</ThemedText>
        </View>
      ) : null}

      {!isProprioCurso ? (
        <ThemedText type="small" themeColor="textSecondary">
          Esta disciplina é da grade de outro curso ({grade.cursoNome}). Para marcá-la como
          concluída ou cursando, abra a grade do seu curso.
        </ThemedText>
      ) : (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Minha marcação
          </ThemedText>
          <FormMessage
            type="error"
            message={
              marcar.isError
                ? getErrorMessage(marcar.error, "Não foi possível salvar a marcação.")
                : undefined
            }
          />
          {status !== "concluida" ? (
            <Button
              title="Marcar como concluída"
              loading={marcar.isPending && marcar.variables?.status === "concluida"}
              disabled={marcar.isPending}
              onPress={() => marcarComo("concluida")}
            />
          ) : null}
          {status !== "cursando" ? (
            <Button
              title="Marcar como cursando"
              variant="secondary"
              loading={marcar.isPending && marcar.variables?.status === "cursando"}
              disabled={marcar.isPending}
              onPress={() => marcarComo("cursando")}
            />
          ) : null}
          {info?.origem === "manual" ? (
            <Button
              title="Remover marcação"
              variant="ghost"
              loading={marcar.isPending && marcar.variables?.status === "none"}
              disabled={marcar.isPending}
              onPress={() => marcarComo("none")}
            />
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
});
