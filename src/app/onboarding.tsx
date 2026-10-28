import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { requestNotificationPermission } from "@/lib/notifications/permissions";
import { useOnboarding } from "@/lib/onboarding/onboarding-provider";

type Slide = {
  key: string;
  icon: React.ComponentProps<typeof MaterialIcons>["name"];
  title: string;
  description: string;
};

const SLIDES: Slide[] = [
  {
    key: "boas-vindas",
    icon: "waves",
    title: "Bem-vindo ao Aquário",
    description:
      "Tudo do Centro de Informática da UFPB em um só lugar, feito por estudantes para estudantes.",
  },
  {
    key: "rotina",
    icon: "schedule",
    title: "Sua rotina no bolso",
    description:
      "Veja a sala da próxima aula, seu horário da semana e o calendário acadêmico, mesmo sem internet.",
  },
  {
    key: "descobrir",
    icon: "explore",
    title: "Descubra o CI",
    description:
      "Encontre laboratórios, grupos, ligas e empresas juniores, além de mapas, guias dos cursos e vagas.",
  },
  {
    key: "avisos",
    icon: "notifications-active",
    title: "Não perca prazos",
    description:
      "Receba lembretes de matrícula, trancamento e novas vagas. Tudo opcional: você pode ativar agora ou depois.",
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { complete } = useOnboarding();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  function handleNext() {
    if (isLast) {
      void complete();
      return;
    }
    const next = index + 1;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  }

  async function handleEnableNotifications() {
    await requestNotificationPermission();
    void complete();
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
      <View style={styles.skip}>
        {!isLast ? <Button title="Pular" variant="ghost" onPress={() => void complete()} /> : null}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={slide => slide.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        getItemLayout={(_data, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]} accessible>
            <View style={[styles.iconCircle, { backgroundColor: theme.backgroundElement }]}>
              <MaterialIcons name={item.icon} size={72} color={theme.primary} />
            </View>
            <ThemedText type="title" style={styles.center}>
              {item.title}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.center}>
              {item.description}
            </ThemedText>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View
          style={styles.dots}
          accessibilityLabel={`Página ${index + 1} de ${SLIDES.length}`}
          accessible
        >
          {SLIDES.map((slide, i) => (
            <View
              key={slide.key}
              style={[
                styles.dot,
                { backgroundColor: i === index ? theme.primary : theme.border },
                i === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
        {isLast ? (
          <Button
            title="Ativar notificações"
            variant="secondary"
            onPress={() => void handleEnableNotifications()}
          />
        ) : null}
        <Button title={isLast ? "Começar" : "Próximo"} onPress={handleNext} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  skip: { alignItems: "flex-end", paddingHorizontal: Spacing.two, minHeight: 44 },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  iconCircle: {
    width: 160,
    height: 160,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.three,
  },
  center: { textAlign: "center" },
  footer: { padding: Spacing.three, gap: Spacing.four },
  dots: { flexDirection: "row", justifyContent: "center", gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: Radius.full },
  dotActive: { width: 24 },
});
