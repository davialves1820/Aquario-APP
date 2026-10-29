import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { CATEGORIA_LABEL, formatPeriodo } from "@/lib/calendar/eventos";
import {
  REMINDER_LEADS,
  getFireDate,
  type Reminder,
  type ReminderLead,
} from "@/lib/notifications/reminders";
import type { EventoCalendario } from "@/types/calendario-academico";

export type EventoCardProps = {
  evento: EventoCalendario;
  /** Evento encerrado: aparece esmaecido e sem lembrete. */
  past?: boolean;
  /** Destaque para os próximos eventos. */
  highlight?: boolean;
  reminder?: Reminder;
  onSchedule: (evento: EventoCalendario, leadDays: ReminderLead) => void;
  onCancel: (evento: EventoCalendario) => void;
};

function formatFireDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm} às ${String(date.getHours()).padStart(2, "0")}h`;
}

/** Evento do calendário com os botões para ativar/cancelar o lembrete. */
export function EventoCard({
  evento,
  past = false,
  highlight = false,
  reminder,
  onSchedule,
  onCancel,
}: EventoCardProps) {
  const theme = useTheme();
  const periodo = formatPeriodo(evento);

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: highlight ? theme.accent : theme.border,
          backgroundColor: theme.backgroundElement,
        },
        past && styles.past,
      ]}
    >
      <ThemedText type="smallBold" themeColor="accent">
        {periodo} · {CATEGORIA_LABEL[evento.categoria]}
      </ThemedText>
      <ThemedText>{evento.descricao}</ThemedText>

      {past ? null : (
        <View style={styles.reminder}>
          <ThemedText type="small" themeColor="textSecondary">
            {reminder?.fireDate
              ? `Lembrete ativo para ${formatFireDate(reminder.fireDate)}.`
              : "Lembrar-me:"}
          </ThemedText>
          <View style={styles.chips}>
            {REMINDER_LEADS.map(({ days, label }) => {
              const active = reminder?.leadDays === days;
              const unavailable = !active && getFireDate(evento, days) === null;
              return (
                <Pressable
                  key={days}
                  accessibilityRole="button"
                  accessibilityLabel={
                    active
                      ? `Cancelar lembrete ${label.toLowerCase()}: ${evento.descricao}`
                      : `Lembrar ${label.toLowerCase()}: ${evento.descricao}`
                  }
                  accessibilityState={{ selected: active, disabled: unavailable }}
                  disabled={unavailable}
                  onPress={() => (active ? onCancel(evento) : onSchedule(evento, days))}
                  style={[
                    styles.chip,
                    { borderColor: theme.primary },
                    active && { backgroundColor: theme.primary },
                    unavailable && styles.unavailable,
                  ]}
                >
                  <ThemedText
                    type="small"
                    style={{ color: active ? theme.primaryForeground : theme.primary }}
                  >
                    {active ? `${label} ✕` : label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.one },
  past: { opacity: 0.55 },
  reminder: { gap: Spacing.one, marginTop: Spacing.one },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  unavailable: { opacity: 0.35 },
});
