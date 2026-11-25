import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { formatarHorario } from "@/lib/schedule/conflitos";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";

export type DisciplinasSemestreListProps = {
  disciplinas: DisciplinaSemestre[];
  disabled?: boolean;
  onRemover: (disciplina: DisciplinaSemestre) => void;
};

/** Disciplinas do semestre com turma e horário, para conferir e remover. */
export function DisciplinasSemestreList({
  disciplinas,
  disabled,
  onRemover,
}: DisciplinasSemestreListProps) {
  const theme = useTheme();

  return (
    <View style={styles.list}>
      {disciplinas.map(disciplina => (
        <View
          key={disciplina.id}
          style={[
            styles.item,
            { borderColor: theme.border, backgroundColor: theme.backgroundElement },
          ]}
        >
          <View style={styles.text}>
            <ThemedText type="smallBold">{disciplina.disciplinaNome}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {[
                disciplina.disciplinaCodigo,
                disciplina.turma ? `Turma ${disciplina.turma}` : null,
                formatarHorario(disciplina.horario) ?? "Sem horário",
              ]
                .filter(Boolean)
                .join(" · ")}
            </ThemedText>
          </View>
          <Button
            title="Remover"
            variant="ghost"
            disabled={disabled}
            accessibilityLabel={`Remover ${disciplina.disciplinaNome}`}
            onPress={() => onRemover(disciplina)}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  item: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  text: { flex: 1, gap: Spacing.half },
});
