import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const getSnapshot = () => onlineManager.isOnline();

/** `true` enquanto o aparelho tem conexão (mesma fonte que o React Query usa). */
export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
