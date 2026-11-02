import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { FloorPlan } from "@/components/mapas/floor-plan";
import { RoomDetails } from "@/components/mapas/room-details";
import { Zoomable } from "@/components/mapas/zoomable";
import { FilterChips } from "@/components/ui/filter-chips";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  findRoomById,
  findRoomByName,
  mapsData,
  searchRooms,
  type RoomRef,
} from "@/lib/mapas/mapas";
import { boundsOf, focusOn, type Transform } from "@/lib/mapas/viewport";
import type { Room } from "@/types/mapa";

const MAX_RESULTADOS = 8;

/** Sala inicial vinda de um link: `?sala=CI 106` (M02) ou `?room=<id>`. */
function initialRoom(params: { sala?: string; room?: string }): RoomRef | null {
  if (params.room) {
    return findRoomById(params.room);
  }
  return params.sala ? findRoomByName(params.sala) : null;
}

export default function MapasScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ sala?: string; room?: string }>();
  const [inicial] = useState(() => initialRoom(params));
  const [buildingId, setBuildingId] = useState(
    inicial?.building.id ?? mapsData.buildings[0]?.id ?? ""
  );
  const building = mapsData.buildings.find(item => item.id === buildingId) ?? mapsData.buildings[0];
  const [floorId, setFloorId] = useState(
    inicial?.floor.id ?? building?.floors.find(f => f.level === 0)?.id ?? ""
  );
  const floor = building?.floors.find(item => item.id === floorId) ?? building?.floors[0];
  const [selectedId, setSelectedId] = useState<string | null>(inicial?.room.id ?? null);
  const [busca, setBusca] = useState(inicial || !params.sala ? "" : params.sala);
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const [focusRoomId, setFocusRoomId] = useState<string | null>(inicial?.room.id ?? null);

  const resultados = useMemo(() => searchRooms(busca).slice(0, MAX_RESULTADOS), [busca]);
  const selected = useMemo(() => {
    const room = floor?.rooms.find(item => item.id === selectedId);
    return room && building && floor ? { building, floor, room } : null;
  }, [building, floor, selectedId]);

  const fit =
    area && floor
      ? Math.min(area.width / floor.blueprint.width, area.height / floor.blueprint.height)
      : 0;
  const frame = floor
    ? { width: floor.blueprint.width * fit, height: floor.blueprint.height * fit }
    : { width: 0, height: 0 };

  const focus = useMemo<Transform | null>(() => {
    const room = floor?.rooms.find(item => item.id === focusRoomId);
    if (!room || !fit) {
      return null;
    }
    const bounds = boundsOf(room.shapes);
    return focusOn(
      {
        x: bounds.x * fit,
        y: bounds.y * fit,
        width: bounds.width * fit,
        height: bounds.height * fit,
      },
      frame.width,
      frame.height
    );
  }, [floor, focusRoomId, fit, frame.width, frame.height]);

  const escolher = ({ building: b, floor: f, room }: RoomRef) => {
    setBuildingId(b.id);
    setFloorId(f.id);
    setSelectedId(room.id);
    setFocusRoomId(room.id);
    setBusca("");
  };
  const trocarPredio = (id: string | null) => {
    const next = mapsData.buildings.find(item => item.id === id);
    if (next) {
      setBuildingId(next.id);
      setFloorId((next.floors.find(f => f.level === 0) ?? next.floors[0])?.id ?? "");
      setSelectedId(null);
      setFocusRoomId(null);
    }
  };
  const trocarAndar = (id: string | null) => {
    if (id) {
      setFloorId(id);
      setSelectedId(null);
      setFocusRoomId(null);
    }
  };
  const tocarSala = (room: Room) =>
    setSelectedId(current => (current === room.id ? null : room.id));
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setArea(current =>
      current?.width === width && current.height === height ? current : { width, height }
    );
  };

  const naoEncontrada = params.sala && !inicial ? params.sala : null;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.controls}>
        <TextField
          label="Buscar sala, laboratório ou professor"
          placeholder="Ex.: CI 312, ARIA, Gilberto"
          value={busca}
          onChangeText={setBusca}
          autoCorrect={false}
          returnKeyType="search"
        />
        {naoEncontrada && busca === naoEncontrada ? (
          <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
            A sala {naoEncontrada} não está nos mapas do CI. Tente buscar por outro nome.
          </ThemedText>
        ) : null}
        {!busca ? (
          <>
            <FilterChips
              options={mapsData.buildings.map(item => ({ value: item.id, label: item.name }))}
              selected={building?.id ?? null}
              onSelect={trocarPredio}
            />
            <FilterChips
              options={(building?.floors ?? []).map(item => ({ value: item.id, label: item.name }))}
              selected={floor?.id ?? null}
              onSelect={trocarAndar}
            />
          </>
        ) : null}
      </View>

      {busca ? (
        <ScrollView contentContainerStyle={styles.results} keyboardShouldPersistTaps="handled">
          {resultados.length === 0 ? (
            <ThemedText themeColor="textSecondary">Nenhuma sala encontrada.</ThemedText>
          ) : null}
          {resultados.map(item => (
            <Pressable
              key={`${item.building.id}-${item.room.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${item.room.location}, ${item.building.name}, ${item.floor.name}`}
              onPress={() => escolher(item)}
              style={({ pressed }) => [
                styles.result,
                { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold">{item.room.location}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[item.room.description, `${item.building.name} · ${item.floor.name}`]
                  .filter(text => text && text !== item.room.location)
                  .join(" · ")}
              </ThemedText>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <>
          <View style={styles.mapArea} onLayout={onLayout} testID="mapa-area">
            {floor && fit ? (
              <Zoomable width={frame.width} height={frame.height} focus={focus}>
                <FloorPlan floor={floor} scale={fit} selectedId={selectedId} onSelect={tocarSala} />
              </Zoomable>
            ) : null}
          </View>
          <ScrollView style={styles.details} contentContainerStyle={styles.detailsContent}>
            {selected ? (
              <RoomDetails value={selected} />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Toque numa sala para ver os detalhes. Use dois dedos para aproximar e toque duas
                vezes para voltar.
              </ThemedText>
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  controls: { padding: Spacing.three, gap: Spacing.two },
  mapArea: { flex: 1, alignItems: "center", justifyContent: "center", margin: Spacing.two },
  details: { maxHeight: "40%" },
  detailsContent: { padding: Spacing.three },
  results: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, gap: Spacing.two },
  result: {
    minHeight: MinTouchTarget,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.half,
  },
  pressed: { opacity: 0.7 },
});
