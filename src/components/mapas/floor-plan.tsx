import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ROOM_TYPE_LABEL, isSelectable } from "@/lib/mapas/mapas";
import { largestShape } from "@/lib/mapas/viewport";
import type { Floor, Room } from "@/types/mapa";

export type FloorPlanProps = {
  floor: Floor;
  /** Pixels de tela por pixel da planta. */
  scale: number;
  selectedId: string | null;
  onSelect: (room: Room) => void;
};

/** Planta do andar: cada forma vira um retângulo; salas selecionáveis respondem ao toque. */
export const FloorPlan = memo(function FloorPlan({
  floor,
  scale,
  selectedId,
  onSelect,
}: FloorPlanProps) {
  const theme = useTheme();

  return (
    <View
      style={{
        width: floor.blueprint.width * scale,
        height: floor.blueprint.height * scale,
        backgroundColor: theme.background,
      }}
    >
      {floor.rooms.map(room => {
        const selectable = isSelectable(room);
        const selected = room.id === selectedId;
        const label = largestShape(room.shapes);
        const fill = selected
          ? theme.primary
          : selectable
            ? theme.backgroundElement
            : room.type === "stairs"
              ? theme.border
              : theme.background;
        return room.shapes.map((shape, index) => {
          const style = {
            left: shape.position.x * scale,
            top: shape.position.y * scale,
            width: shape.size.width * scale,
            height: shape.size.height * scale,
            backgroundColor: fill,
            borderColor: selected ? theme.primary : theme.border,
          };
          const text =
            shape === label && selectable ? (
              <Text
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
                style={[styles.label, { color: selected ? theme.primaryForeground : theme.text }]}
              >
                {room.location}
              </Text>
            ) : null;
          if (!selectable) {
            return (
              <View
                key={`${room.id}-${index}`}
                style={[styles.shape, style]}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              />
            );
          }
          return (
            <Pressable
              key={`${room.id}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`${room.location}, ${ROOM_TYPE_LABEL[room.type]}`}
              accessibilityState={{ selected }}
              // Só a forma com rótulo entra no leitor de tela, para a sala não aparecer repetida.
              accessible={shape === label}
              onPress={() => onSelect(room)}
              style={[styles.shape, style]}
            >
              {text}
            </Pressable>
          );
        });
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  shape: {
    position: "absolute",
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  label: { fontSize: 9, fontWeight: "600", textAlign: "center", paddingHorizontal: 1 },
});
