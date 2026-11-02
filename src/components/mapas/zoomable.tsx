import { useEffect, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import {
  MAX_SCALE,
  MIN_SCALE,
  clamp,
  clampTranslation,
  type Transform,
} from "@/lib/mapas/viewport";

export type ZoomableProps = {
  width: number;
  height: number;
  /** Quando muda, anima até essa transformação (ex.: centralizar a sala buscada). */
  focus: Transform | null;
  children: ReactNode;
};

/** Pinça para zoom, arrasto para mover e toque duplo para voltar ao tamanho original. */
export function Zoomable({ width, height, focus, children }: ZoomableProps) {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const size = useSharedValue({ width, height });

  useEffect(() => {
    size.set({ width, height });
  }, [size, width, height]);

  useEffect(() => {
    const target = focus ?? { scale: 1, translateX: 0, translateY: 0 };
    scale.set(withTiming(target.scale));
    translateX.set(withTiming(target.translateX));
    translateY.set(withTiming(target.translateY));
  }, [focus, scale, translateX, translateY]);

  const apply = (next: Transform) => {
    "worklet";
    const bounded = clampTranslation(next, size.get().width, size.get().height);
    scale.set(bounded.scale);
    translateX.set(bounded.translateX);
    translateY.set(bounded.translateY);
  };

  const pinch = usePinchGesture({
    onUpdate: event => {
      const nextScale = clamp(scale.get() * event.scaleChange, MIN_SCALE, MAX_SCALE);
      // Mantém parado o ponto entre os dedos: q - C - t escala junto com a planta.
      const qx = event.focalX - size.get().width / 2;
      const qy = event.focalY - size.get().height / 2;
      const ratio = nextScale / scale.get();
      apply({
        scale: nextScale,
        translateX: qx - (qx - translateX.get()) * ratio,
        translateY: qy - (qy - translateY.get()) * ratio,
      });
    },
  });
  const pan = usePanGesture({
    minDistance: 8,
    onUpdate: event => {
      apply({
        scale: scale.get(),
        translateX: translateX.get() + event.changeX,
        translateY: translateY.get() + event.changeY,
      });
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      scale.set(withTiming(1));
      translateX.set(withTiming(0));
      translateY.set(withTiming(0));
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.frame, { width, height }]}>
        <Animated.View style={[{ width, height }, animatedStyle]}>{children}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden" },
});
