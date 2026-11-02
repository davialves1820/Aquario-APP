import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { LinkList } from "@/components/entidades/link-list";
import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { safeUrl } from "@/lib/entidades/entidades";
import { ROOM_TYPE_LABEL, professorsOf, type RoomRef } from "@/lib/mapas/mapas";

/** Detalhes da sala selecionada: tipo, andar, capacidade, professores e laboratórios. */
export function RoomDetails({ value }: { value: RoomRef }) {
  const theme = useTheme();
  const { building, floor, room } = value;
  const professores = professorsOf(room);
  const info = [
    ROOM_TYPE_LABEL[room.type],
    `${building.name} · ${floor.name}`,
    room.capacity ? `${room.capacity} lugares` : null,
  ].filter(Boolean);

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.card,
        { borderColor: theme.primary, backgroundColor: theme.backgroundElement },
      ]}
    >
      <ThemedText type="subtitle">{room.location}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {info.join(" · ")}
      </ThemedText>
      {room.description && room.description !== room.location ? (
        <ThemedText type="small">{room.description}</ThemedText>
      ) : null}
      {room.department ? <ThemedText type="small">{room.department}</ThemedText> : null}

      {professores.length ? (
        <View style={styles.block}>
          <ThemedText type="smallBold">Professores</ThemedText>
          {professores.map(professor => {
            const sigaa = safeUrl(professor.sigaa);
            return (
              <View key={professor.id} style={styles.professor}>
                <ThemedText type="small">{professor.name}</ThemedText>
                {sigaa ? <LinkList links={[{ label: "Perfil no SIGAA", url: sigaa }]} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {room.labs?.length ? (
        <View style={styles.block}>
          <ThemedText type="smallBold">Laboratórios</ThemedText>
          {room.labs.map(slug => (
            <Button
              key={slug}
              title={`Ver ${slug.toUpperCase()}`}
              variant="ghost"
              onPress={() => router.push({ pathname: "/entidades/[slug]", params: { slug } })}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.one },
  block: { gap: Spacing.one, marginTop: Spacing.two },
  professor: { gap: Spacing.half },
});
