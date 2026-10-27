import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";

export type ModulePlaceholderProps = {
  title: string;
  code: string;
  description: string;
};

/** Tela provisória para módulos do TAP (M01–M10) ainda não implementados. */
export function ModulePlaceholder({ title, code, description }: ModulePlaceholderProps) {
  return (
    <Screen>
      <ThemedText type="title">{title}</ThemedText>
      <ThemedText themeColor="textSecondary">{description}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Módulo {code} — em desenvolvimento.
      </ThemedText>
    </Screen>
  );
}
