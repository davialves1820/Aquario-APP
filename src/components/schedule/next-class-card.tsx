import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DAY_NAMES, type ProximaAula } from "@/lib/schedule/horario";

export type NextClassCardProps = {
  aula: ProximaAula | null;
  /** Sala da aula (ex.: `CI 106`), quando a oferta do SACI a resolve. */
  sala?: string | null;
};

/** Card "Próxima aula": disciplina, dia, horário e sala. */
export function NextClassCard({ aula, sala }: NextClassCardProps) {
  const theme = useTheme();

  if (!aula) {
    return (
      <View
        accessible
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        <ThemedText type="subtitle">Próxima aula</ThemedText>
        <ThemedText themeColor="textSecondary">Nenhuma aula com horário neste semestre.</ThemedText>
      </View>
    );
  }

  const when = `${DAY_NAMES[aula.day] ?? ""}, ${aula.start} às ${aula.end}`;
  const whenAndWhere = sala ? `${when}. Sala ${sala}.` : `${when}.`;
  const title = aula.emAndamento ? "Aula em andamento" : "Próxima aula";
  const turma = aula.disciplina.turma ? `Turma ${aula.disciplina.turma}` : null;

  return (
    <View style={styles.wrapper}>
      <View
        accessible
        accessibilityLabel={`${title}: ${aula.disciplina.disciplinaNome}. ${whenAndWhere}`}
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.primary },
        ]}
      >
        <ThemedText type="smallBold" themeColor="accent">
          {title}
        </ThemedText>
        <ThemedText type="subtitle">{aula.disciplina.disciplinaNome}</ThemedText>
        <ThemedText>{when}</ThemedText>
        {sala ? <ThemedText>Sala {sala}</ThemedText> : null}
        {turma ? (
          <ThemedText type="small" themeColor="textSecondary">
            {turma}
          </ThemedText>
        ) : null}
      </View>
      {/* Fora do card `accessible`, para o botão ser focável pelo leitor de tela. */}
      {sala ? (
        <Button
          title={`Ver ${sala} no mapa`}
          variant="secondary"
          onPress={() => router.push({ pathname: "/mapas", params: { sala } })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.one },
});
