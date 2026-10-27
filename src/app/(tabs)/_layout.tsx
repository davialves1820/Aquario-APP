import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import type { ColorValue } from "react-native";

import { useTheme } from "@/hooks/use-theme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <MaterialIcons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: tabIcon("home") }} />
      <Tabs.Screen
        name="disciplinas"
        options={{ title: "Disciplinas", tabBarIcon: tabIcon("schedule") }}
      />
      <Tabs.Screen
        name="calendario"
        options={{ title: "Calendário", tabBarIcon: tabIcon("event") }}
      />
      <Tabs.Screen
        name="explorar"
        options={{ title: "Explorar", tabBarIcon: tabIcon("explore") }}
      />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: tabIcon("person") }} />
    </Tabs>
  );
}
