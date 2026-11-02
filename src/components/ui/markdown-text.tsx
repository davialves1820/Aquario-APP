import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { resolveMediaUrl } from "@/lib/media";
import { openLink } from "@/lib/open-link";
import { parseMarkdown, type Block, type Span } from "@/lib/text/markdown";

function Spans({ spans }: { spans: Span[] }) {
  const theme = useTheme();
  return spans.map((span, index) => {
    const style = span.bold ? styles.bold : undefined;
    if (span.type === "link") {
      return (
        <ThemedText
          key={index}
          accessibilityRole="link"
          onPress={() => openLink(span.url)}
          style={[styles.link, { color: theme.accent }, style]}
        >
          {span.text}
        </ThemedText>
      );
    }
    return style ? (
      <ThemedText key={index} style={style}>
        {span.text}
      </ThemedText>
    ) : (
      span.text
    );
  });
}

function MarkdownImage({ alt, url }: { alt: string; url: string }) {
  const theme = useTheme();
  const [aspectRatio, setAspectRatio] = useState(4 / 3);
  const source = resolveMediaUrl(url);
  if (!source) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={alt || "Imagem"}
      accessibilityHint="Abre a imagem em tela cheia"
      onPress={() => openLink(source)}
    >
      <Image
        source={source}
        style={[styles.image, { aspectRatio, backgroundColor: theme.backgroundElement }]}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={150}
        accessibilityIgnoresInvertColors
        onLoad={event => {
          const { width, height } = event.source;
          if (width && height) {
            setAspectRatio(width / height);
          }
        }}
      />
    </Pressable>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "image":
      return <MarkdownImage alt={block.alt} url={block.url} />;
    case "heading":
      return (
        <ThemedText
          type={block.level <= 2 ? "subtitle" : "smallBold"}
          accessibilityRole="header"
          style={block.level <= 2 ? styles.heading : undefined}
        >
          <Spans spans={block.spans} />
        </ThemedText>
      );
    case "bullet":
    case "numbered":
      return (
        <View style={styles.item}>
          <ThemedText>{block.type === "bullet" ? "•" : `${block.number}.`}</ThemedText>
          <ThemedText style={styles.itemText}>
            <Spans spans={block.spans} />
          </ThemedText>
        </View>
      );
    default:
      return (
        <ThemedText>
          <Spans spans={block.spans} />
        </ThemedText>
      );
  }
}

/**
 * Renderiza o Markdown simples de guias e projetos (ver `parseMarkdown`) com o tema e a fonte
 * dinâmica do sistema. Links abrem no app ou no navegador (`openLink`).
 */
export function MarkdownText({ text }: { text: string | null | undefined }) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);

  return (
    <View style={styles.container}>
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  bold: { fontWeight: "700" },
  link: { textDecorationLine: "underline" },
  heading: { marginTop: Spacing.two },
  item: { flexDirection: "row", gap: Spacing.two, paddingLeft: Spacing.one },
  itemText: { flex: 1 },
  image: { width: "100%", borderRadius: Radius.md },
});
