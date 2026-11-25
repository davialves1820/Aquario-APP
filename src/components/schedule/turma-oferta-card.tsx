import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { formatarHorario } from "@/lib/schedule/conflitos";
import type { DisciplinaSemestre } from "@/types/minhas-disciplinas";
import type { SaciTurma } from "@/types/saci";

export type TurmaOfertaCardProps = {
  turma: SaciTurma;
  /** A mesma disciplina já na grade (em qualquer turma), se houver. */
  naGrade: DisciplinaSemestre | null;
  /** Outras disciplinas da grade com horário em choque. */
  conflitos: DisciplinaSemestre[];
  disabled?: boolean;
  onAdicionar: (turma: SaciTurma) => void;
};

/** Turma da oferta do SACI com horário, sala, situação na grade e conflitos. */
export const TurmaOfertaCard = memo(function TurmaOfertaCard({
  turma,
  naGrade,
  conflitos,
  disabled,
  onAdicionar,
}: TurmaOfertaCardProps) {
  const theme = useTheme();
  const mesmaTurma = naGrade !== null && naGrade.turma === turma.turma;
  const horario = formatarHorario(turma.horario) ?? turma.horario;

  let situacao: string | null = null;
  if (mesmaTurma) {
    situacao = "Já está na sua grade.";
  } else if (naGrade) {
    situacao = `Você está na turma ${naGrade.turma ?? "sem número"}; adicionar troca de turma.`;
  }

  return (
    <View
      style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
    >
      <ThemedText type="smallBold">{turma.nome || turma.codigo}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[turma.codigo, `Turma ${turma.turma}`, turma.docente].filter(Boolean).join(" · ")}
      </ThemedText>
      <ThemedText type="small" themeColor="accent">
        {horario} · {turma.bloco} {turma.sala}
      </ThemedText>
      {situacao ? (
        <ThemedText type="small" themeColor="textSecondary">
          {situacao}
        </ThemedText>
      ) : null}
      {conflitos.length > 0 ? (
        <ThemedText type="small" themeColor="danger">
          Conflito de horário com {conflitos.map(c => c.disciplinaNome).join(", ")}.
        </ThemedText>
      ) : null}
      <Button
        title={mesmaTurma ? "Adicionada" : naGrade ? "Trocar para esta turma" : "Adicionar"}
        variant={mesmaTurma ? "secondary" : "primary"}
        disabled={mesmaTurma || disabled}
        accessibilityLabel={`${mesmaTurma ? "Adicionada" : "Adicionar"} ${turma.nome || turma.codigo}, turma ${turma.turma}`}
        onPress={() => onAdicionar(turma)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.one,
  },
});
