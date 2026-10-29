import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CategoriaFilter } from "@/components/calendar/categoria-filter";
import { EventoCard } from "@/components/calendar/evento-card";
import { OfflineNotice } from "@/components/schedule/offline-notice";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useCalendarioAcademico } from "@/hooks/use-calendario-academico";
import { useLembretes } from "@/hooks/use-lembretes";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  categoriasPresentes,
  filterByCategoria,
  getProximos,
  groupByMes,
  isPast,
} from "@/lib/calendar/eventos";
import type { ReminderLead } from "@/lib/notifications/reminders";
import type { CategoriaEvento, EventoCalendario } from "@/types/calendario-academico";

export default function CalendarioScreen() {
  const { semestre, eventos, isPending, isError, error, isEmpty, isOffline, lastUpdated, refetch } =
    useCalendarioAcademico();
  const lembretes = useLembretes();
  const [categoria, setCategoria] = useState<CategoriaEvento | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const categorias = useMemo(() => categoriasPresentes(eventos), [eventos]);
  const filtrados = useMemo(() => filterByCategoria(eventos, categoria), [eventos, categoria]);
  const proximos = useMemo(() => getProximos(filtrados), [filtrados]);
  // Os próximos aparecem só no destaque; o restante vai agrupado por mês.
  const meses = useMemo(() => {
    const ids = new Set(proximos.map(evento => evento.id));
    return groupByMes(filtrados.filter(evento => !ids.has(evento.id)));
  }, [filtrados, proximos]);

  const agendar = async (evento: EventoCalendario, leadDays: ReminderLead) => {
    setAviso(null);
    const ok = await lembretes.agendar({ evento, leadDays });
    if (!ok) {
      setAviso(
        "Não foi possível agendar o lembrete. Verifique se as notificações estão permitidas nas configurações do aparelho."
      );
    }
  };
  const cancelar = async (evento: EventoCalendario) => {
    setAviso(null);
    await lembretes.cancelar(evento.id);
  };

  const renderEvento = (evento: EventoCalendario, highlight = false) => (
    <EventoCard
      key={evento.id}
      evento={evento}
      past={isPast(evento)}
      highlight={highlight}
      reminder={lembretes.porEvento[evento.id]}
      onSchedule={agendar}
      onCancel={cancelar}
    />
  );

  return (
    <Screen>
      <ThemedText type="title">Calendário acadêmico</ThemedText>
      {semestre ? (
        <ThemedText themeColor="textSecondary">Semestre {semestre.nome} · UFPB</ThemedText>
      ) : null}
      <OfflineNotice isOffline={isOffline} lastUpdated={lastUpdated} />
      {aviso ? <FormMessage type="error" message={aviso} /> : null}

      {isPending ? (
        <ThemedText themeColor="textSecondary">Carregando calendário...</ThemedText>
      ) : null}

      {isError ? (
        <>
          <FormMessage
            type="error"
            message={getErrorMessage(error, "Não foi possível carregar o calendário.")}
          />
          <Button title="Tentar novamente" onPress={() => void refetch()} />
        </>
      ) : null}

      {isEmpty ? (
        <ThemedText themeColor="textSecondary">Nenhum semestre cadastrado ainda.</ThemedText>
      ) : null}

      {semestre ? (
        <>
          <CategoriaFilter categorias={categorias} selected={categoria} onSelect={setCategoria} />

          {proximos.length > 0 ? (
            <View style={styles.section}>
              <ThemedText type="subtitle">Próximas datas</ThemedText>
              {proximos.map(evento => renderEvento(evento, true))}
            </View>
          ) : null}

          {meses.length === 0 ? (
            <ThemedText themeColor="textSecondary">Nenhum evento nesta categoria.</ThemedText>
          ) : null}
          {meses.map(mes => (
            <View key={mes.key} style={styles.section}>
              <ThemedText type="subtitle">
                {mes.label.charAt(0).toUpperCase() + mes.label.slice(1)}
              </ThemedText>
              {mes.eventos.map(evento => renderEvento(evento))}
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: Spacing.two } });
