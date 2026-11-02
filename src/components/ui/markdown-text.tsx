import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { parseMarkdown, type Span } from "@/lib/text/markdown";

function Spans({ spans }: { spans: Span[] }) {
  return spans.map((span, index) =>
    span.bold ? (
      <ThemedText key={index} style={styles.bold}>
        {span.text}
      </ThemedText>
    ) : (
      span.text
    )
  );
}

/** Renderiza o Markdown simples dos projetos (ver `parseMarkdown`). */
export function MarkdownText({ text }: { text: string | null | undefined }) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);

  return (
    <View style={styles.container}>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <ThemedText key={index} type="smallBold" accessibilityRole="header">
              <Spans spans={block.spans} />
            </ThemedText>
          );
        }
        return (
          <ThemedText key={index}>
            {block.type === "bullet" ? "•  " : null}
            <Spans spans={block.spans} />
          </ThemedText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  bold: { fontWeight: "700" },
});
