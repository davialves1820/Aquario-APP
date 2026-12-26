import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelReminder,
  listReminders,
  scheduleReminder,
  type Reminder,
  type ReminderLead,
} from "@/lib/notifications/reminders";
import { queryKeys } from "@/lib/query/query-keys";
import type { EventoCalendario } from "@/types/calendario-academico";

/**
 * Lembretes locais do calendário. `porEvento` indexa os pendentes por id do evento;
 * `agendar` retorna `false` quando não há permissão ou o horário já passou. Tudo é local, então
 * `networkMode: "always"` faz funcionar também sem internet.
 */
export function useLembretes() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.lembretes,
    queryFn: listReminders,
    networkMode: "always",
  });
  const refresh = () => client.invalidateQueries({ queryKey: queryKeys.lembretes });

  const agendar = useMutation({
    networkMode: "always",
    mutationFn: async ({
      evento,
      leadDays,
    }: {
      evento: EventoCalendario;
      leadDays: ReminderLead;
    }) => (await scheduleReminder(evento, leadDays)) !== null,
    onSettled: refresh,
  });
  const cancelar = useMutation({
    networkMode: "always",
    mutationFn: (eventoId: string) => cancelReminder(eventoId),
    onSettled: refresh,
  });

  const porEvento: Record<string, Reminder> = {};
  for (const reminder of query.data ?? []) {
    porEvento[reminder.eventoId] = reminder;
  }

  return {
    porEvento,
    agendar: agendar.mutateAsync,
    cancelar: cancelar.mutateAsync,
    isBusy: agendar.isPending || cancelar.isPending,
  };
}
