import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/entidades/avatar";
import { LinkList } from "@/components/entidades/link-list";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { MarkdownText } from "@/components/ui/markdown-text";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useProjeto } from "@/hooks/use-entidades";
import { usePodeEditarProjeto } from "@/hooks/use-gestao-projetos";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { safeUrl } from "@/lib/entidades/entidades";
import { resolveMediaUrl } from "@/lib/media";
import type { AutorProjeto, Projeto } from "@/types/projeto";

function formatMesAno(iso: string): string {
  const date = new Date(iso);
  return `${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`;
}

function periodo(projeto: Projeto): string | null {
  if (!projeto.dataInicio) {
    return null;
  }
  const inicio = formatMesAno(projeto.dataInicio);
  return projeto.dataFim ? `${inicio} – ${formatMesAno(projeto.dataFim)}` : `Desde ${inicio}`;
}

function linksDoProjeto(projeto: Projeto) {
  return [
    { label: "Repositório", url: safeUrl(projeto.urlRepositorio) },
    { label: "Demonstração", url: safeUrl(projeto.urlDemo) },
    { label: "Link", url: safeUrl(projeto.urlOutro) },
  ].flatMap(link => (link.url ? [{ label: link.label, url: link.url }] : []));
}

function AutorRow({ autor }: { autor: AutorProjeto }) {
  const nome = autor.entidade?.nome ?? autor.usuario?.nome ?? "";
  const foto = autor.entidade?.urlFoto ?? autor.usuario?.urlFotoPerfil;
  const conteudo = (
    <>
      <Avatar uri={foto} nome={nome} size={36} shape={autor.entidade ? "square" : "circle"} />
      <ThemedText type="small" style={styles.autorNome}>
        {nome}
        {autor.autorPrincipal ? " (principal)" : ""}
      </ThemedText>
    </>
  );
  const entidade = autor.entidade;
  const pessoaSlug = autor.usuario?.slug;
  if (!entidade && pessoaSlug) {
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Abrir perfil de ${nome}`}
        onPress={() => router.push({ pathname: "/usuarios/[slug]", params: { slug: pessoaSlug } })}
        style={({ pressed }) => [styles.autor, pressed && styles.pressed]}
      >
        {conteudo}
      </Pressable>
    );
  }
  if (!entidade) {
    return <View style={styles.autor}>{conteudo}</View>;
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Abrir ${entidade.nome}`}
      onPress={() =>
        router.push({ pathname: "/entidades/[slug]", params: { slug: entidade.slug } })
      }
      style={({ pressed }) => [styles.autor, pressed && styles.pressed]}
    >
      {conteudo}
    </Pressable>
  );
}

export default function ProjetoScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const { data: projeto, isPending, error, refetch } = useProjeto(slug);
  const podeEditar = usePodeEditarProjeto(projeto);

  if (!projeto) {
    const notFound = isApiError(error) && error.status === 404;
    return (
      <Screen edges={[]}>
        {isPending ? (
          <ThemedText themeColor="textSecondary">Carregando projeto...</ThemedText>
        ) : notFound ? (
          <ThemedText themeColor="textSecondary">Projeto não encontrado.</ThemedText>
        ) : (
          <>
            <FormMessage
              type="error"
              message={getErrorMessage(error, "Não foi possível carregar o projeto.")}
            />
            <Button title="Tentar novamente" onPress={() => void refetch()} />
          </>
        )}
      </Screen>
    );
  }

  const capa = resolveMediaUrl(projeto.urlImagem);
  const quando = periodo(projeto);

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Projeto" }} />
      {capa ? (
        <Image
          source={capa}
          style={styles.capa}
          contentFit="cover"
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      ) : null}

      <View style={styles.block}>
        <ThemedText type="subtitle">{projeto.titulo}</ThemedText>
        {projeto.subtitulo ? (
          <ThemedText themeColor="textSecondary">{projeto.subtitulo}</ThemedText>
        ) : null}
        {quando ? (
          <ThemedText type="small" themeColor="textSecondary">
            {quando}
          </ThemedText>
        ) : null}
        {projeto.tags.length ? (
          <ThemedText type="small" themeColor="accent">
            {projeto.tags.map(tag => `#${tag}`).join("  ")}
          </ThemedText>
        ) : null}
      </View>

      {projeto.status && projeto.status !== "PUBLICADO" ? (
        <ThemedText type="smallBold" themeColor="accent">
          {projeto.status === "RASCUNHO"
            ? "Rascunho: só autores e administradores veem este projeto."
            : "Arquivado: o projeto saiu do catálogo."}
        </ThemedText>
      ) : null}
      {podeEditar ? (
        <Button
          title="Editar projeto"
          variant="secondary"
          onPress={() =>
            router.push({ pathname: "/projetos/editar/[slug]", params: { slug: projeto.slug } })
          }
        />
      ) : null}

      <LinkList links={linksDoProjeto(projeto)} />

      {projeto.autores.length ? (
        <View style={styles.block}>
          <ThemedText type="smallBold" accessibilityRole="header">
            Autores
          </ThemedText>
          {projeto.autores.map(autor => (
            <AutorRow key={autor.id} autor={autor} />
          ))}
        </View>
      ) : null}

      {projeto.textContent ? <MarkdownText text={projeto.textContent} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  capa: { width: "100%", aspectRatio: 16 / 9, borderRadius: Radius.md },
  block: { gap: Spacing.two },
  autor: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  autorNome: { flex: 1 },
  pressed: { opacity: 0.7 },
});
