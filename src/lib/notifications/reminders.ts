import * as Notifications from "expo-notifications";
import { SchedulableTriggerInputTypes } from "expo-notifications";

import { dayParts, toDayKey } from "@/lib/calendar/eventos";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import type { EventoCalendario } from "@/types/calendario-academico";

/** Quando avisar, em dias antes do início do evento. */
export const REMINDER_LEADS = [
  { days: 0, label: "No dia" },
  { days: 1, label: "1 dia antes" },
  { days: 3, label: "3 dias antes" },
] as const;

export type ReminderLead = (typeof REMINDER_LEADS)[number]["days"];

/** Hora local em que o lembrete dispara. */
export const REMINDER_HOUR = 8;

export type Reminder = {
  eventoId: string;
  leadDays: ReminderLead;
  fireDate: Date | null;
};

const ID_PREFIX = "calendario-";

/** Identificador estável: reagendar o mesmo evento substitui o lembrete anterior. */
export const reminderId = (eventoId: string) => `${ID_PREFIX}${eventoId}`;

/** Mostra os avisos também com o app aberto. Chamar uma vez na inicialização. */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
  });
}

/** Data do disparo (`REMINDER_HOUR` local), ou `null` se já passou. */
export function getFireDate(
  evento: Pick<EventoCalendario, "dataInicio">,
  leadDays: ReminderLead,
  now: Date = new Date()
): Date | null {
  const { year, month, day } = dayParts(toDayKey(evento.dataInicio));
  const fire = new Date(year, month - 1, day - leadDays, REMINDER_HOUR, 0, 0, 0);
  return fire.getTime() > now.getTime() ? fire : null;
}

/**
 * Agenda (ou reagenda) o lembrete do evento. Retorna a data do disparo, ou `null` se faltou
 * permissão ou o horário já passou. O agendamento é do sistema, então dispara com o app fechado.
 */
export async function scheduleReminder(
  evento: EventoCalendario,
  leadDays: ReminderLead
): Promise<Date | null> {
  const fireDate = getFireDate(evento, leadDays);
  if (!fireDate || !(await requestNotificationPermission())) {
    return null;
  }
  const identifier = reminderId(evento.id);
  await Notifications.cancelScheduledNotificationAsync(identifier);
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: leadDays === 0 ? "Hoje no calendário acadêmico" : "Calendário acadêmico",
      body: evento.descricao,
      data: { eventoId: evento.id, leadDays, fireAt: fireDate.getTime() },
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: fireDate, channelId: "default" },
  });
  return fireDate;
}

export async function cancelReminder(eventoId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(reminderId(eventoId));
}

/** Lembretes pendentes (a fonte da verdade é o agendador do sistema). */
export async function listReminders(): Promise<Reminder[]> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminders: Reminder[] = [];
  for (const { identifier, content } of scheduled) {
    if (!identifier.startsWith(ID_PREFIX)) {
      continue;
    }
    const data = content.data as { eventoId?: string; leadDays?: ReminderLead; fireAt?: number };
    reminders.push({
      eventoId: data.eventoId ?? identifier.slice(ID_PREFIX.length),
      leadDays: data.leadDays ?? 1,
      fireDate: typeof data.fireAt === "number" ? new Date(data.fireAt) : null,
    });
  }
  return reminders;
}
