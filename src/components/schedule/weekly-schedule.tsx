import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { DiaDaGrade } from "@/lib/schedule/horario";

export type WeeklyScheduleProps = {
  dias: DiaDaGrade[];
  /** Sala por id de `DisciplinaSemestre`. */
  salas?: Record<string, string>;
};

/** Grade semanal agrupada por dia. */
export function WeeklySchedule({ dias, salas = {} }: WeeklyScheduleProps) {
  const theme = useTheme();

  if (dias.length === 0) {
    return (
      <ThemedText themeColor="textSecondary">
        Você ainda não tem disciplinas com horário neste semestre.
      </ThemedText>
    );
  }

  return (
    <View style={styles.list}>
      {dias.map(dia => (
        <View key={dia.day} style={styles.day}>
          <ThemedText type="subtitle">{dia.label}</ThemedText>
          {dia.aulas.map(aula => {
            const sala = salas[aula.disciplina.id];
            return (
              <Pressable
                key={`${aula.disciplina.id}-${aula.start}`}
                accessible
                accessibilityLabel={`${aula.disciplina.disciplinaNome}, das ${aula.start} às ${aula.end}${sala ? `, sala ${sala}` : ""}`}
                accessibilityRole={sala ? "button" : undefined}
                accessibilityHint={sala ? "Abre a sala no mapa" : undefined}
                disabled={!sala}
                onPress={() => sala && router.push({ pathname: "/mapas", params: { sala } })}
                style={({ pressed }) => [
                  styles.item,
                  { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText type="smallBold" themeColor="accent">
                  {aula.start} – {aula.end}
                  {sala ? ` · ${sala}` : ""}
                </ThemedText>
                <ThemedText>{aula.disciplina.disciplinaNome}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {[aula.disciplina.disciplinaCodigo, aula.disciplina.docente]
                    .filter(Boolean)
                    .join(" · ")}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.four },
  day: { gap: Spacing.two },
  item: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.half },
  pressed: { opacity: 0.7 },
});
