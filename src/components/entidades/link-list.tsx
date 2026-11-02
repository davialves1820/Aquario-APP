import { Linking, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Spacing } from "@/constants/theme";

export type LinkListProps = { links: { label: string; url: string }[] };

/** Botões que abrem links externos no navegador ou app correspondente. */
export function LinkList({ links }: LinkListProps) {
  if (!links.length) {
    return null;
  }
  return (
    <View style={styles.row}>
      {links.map(link => (
        <Button
          key={link.label}
          title={link.label}
          variant="secondary"
          accessibilityHint="Abre fora do app"
          onPress={() => void Linking.openURL(link.url)}
          style={styles.button}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  button: { flexGrow: 1 },
});
