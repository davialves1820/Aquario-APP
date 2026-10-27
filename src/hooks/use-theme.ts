import { useColorScheme } from "react-native";

import { Colors, type ColorScheme } from "@/constants/theme";

export function useColorSchemeName(): ColorScheme {
  return useColorScheme() === "dark" ? "dark" : "light";
}

export function useTheme() {
  return Colors[useColorSchemeName()];
}
