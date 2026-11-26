import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { FilterChips } from "@/components/ui/filter-chips";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import type { PlannerGoal } from "@/lib/planejador/planner/types";
import { PRIORIDADES, type Prioridade } from "@/lib/planejamento/entrada";

export type DisciplinaPrioridadeRowProps = {
  disciplina: PlannerGoal;
  prioridade: Prioridade;
  onMudar: (codigo: string, prioridade: Prioridade) => void;
};

/** Disciplina com oferta no semestre e a prioridade escolhida para o cálculo. */
export const DisciplinaPrioridadeRow = memo(function DisciplinaPrioridadeRow({
  disciplina,
  prioridade,
  onMudar,
}: DisciplinaPrioridadeRowProps) {
  const detalhe = [
    disciplina.code,
    disciplina.period ? `${disciplina.period}º período` : null,
    disciplina.curricularRequired === false ? "optativa" : null,
    disciplina.workload ? `${disciplina.workload} h` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.row}>
      <ThemedText type="smallBold">{disciplina.name}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {detalhe}
      </ThemedText>
      <FilterChips
        options={PRIORIDADES}
        selected={prioridade}
        onSelect={value => onMudar(disciplina.code, value ?? "optional")}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { gap: Spacing.one },
});
