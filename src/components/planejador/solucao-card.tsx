import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { PlannerSolution } from "@/lib/planejador/planner/types";
import { resumoSolucao } from "@/lib/planejamento/entrada";
import { formatarHorario } from "@/lib/schedule/conflitos";

export type SolucaoCardProps = {
  solucao: PlannerSolution;
  indice: number;
  /** Ausente quando a opção não pode ir para Minhas Disciplinas (outro semestre). */
  onUsar?: (solucao: PlannerSolution) => void;
  disabled?: boolean;
};

/** Uma combinação de turmas sem conflito, com horário de cada turma. */
export function SolucaoCard({ solucao, indice, onUsar, disabled }: SolucaoCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
    >
      <ThemedText type="smallBold" themeColor="accent">
        Opção {indice + 1}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {resumoSolucao(solucao)}
      </ThemedText>
      {solucao.selections.map(({ goal, offer, conditional }) => (
        <View key={offer.id} style={styles.item}>
          <ThemedText type="smallBold">{goal.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[offer.code, `Turma ${offer.section}`, offer.teacher].filter(Boolean).join(" · ")}
          </ThemedText>
          <ThemedText type="small">{formatarHorario(offer.schedule) ?? offer.schedule}</ThemedText>
          {conditional.length > 0 ? (
            <ThemedText type="small" themeColor="danger">
              Condicional: {conditional.join("; ")}
            </ThemedText>
          ) : null}
        </View>
      ))}
      {onUsar ? (
        <Button
          title="Usar em Minhas Disciplinas"
          variant="secondary"
          disabled={disabled}
          accessibilityLabel={`Usar a opção ${indice + 1} em Minhas Disciplinas`}
          onPress={() => onUsar(solucao)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.two },
  item: { gap: Spacing.half },
});
