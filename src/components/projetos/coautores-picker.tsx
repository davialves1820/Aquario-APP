import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useEntidades } from "@/hooks/use-entidades";
import { BUSCA_USUARIOS_MIN, useBuscarUsuarios } from "@/hooks/use-gestao-projetos";
import { useTheme } from "@/hooks/use-theme";
import type { CoAutor } from "@/lib/projetos/form-projeto";

const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export type CoAutoresPickerProps = {
  value: CoAutor[];
  onChange: (value: CoAutor[]) => void;
};

/** Busca pessoas (pela API) e entidades (pela lista pública) para adicionar como coautoras. */
export function CoAutoresPicker({ value, onChange }: CoAutoresPickerProps) {
  const theme = useTheme();
  const [busca, setBusca] = useState("");
  const usuarios = useBuscarUsuarios(busca);
  const entidades = useEntidades();
  const termo = semAcento(busca.trim());

  const resultados = useMemo<CoAutor[]>(() => {
    if (termo.length < BUSCA_USUARIOS_MIN) {
      return [];
    }
    const escolhidos = new Set(value.map(item => `${item.tipo}:${item.id}`));
    const pessoas = (usuarios.data ?? []).map(item => ({
      tipo: "usuario" as const,
      id: item.id,
      nome: item.nome,
    }));
    const orgs = (entidades.data ?? [])
      .filter(item => semAcento(item.nome).includes(termo))
      .slice(0, 5)
      .map(item => ({ tipo: "entidade" as const, id: item.id, nome: item.nome }));
    return [...pessoas, ...orgs].filter(item => !escolhidos.has(`${item.tipo}:${item.id}`));
  }, [termo, usuarios.data, entidades.data, value]);

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">Coautores (opcional)</ThemedText>
      {value.map(item => (
        <View
          key={`${item.tipo}:${item.id}`}
          style={[styles.linha, { backgroundColor: theme.backgroundElement }]}
        >
          <ThemedText style={styles.nome}>
            {item.nome}
            <ThemedText type="small" themeColor="textSecondary">
              {item.tipo === "entidade" ? "  entidade" : "  pessoa"}
            </ThemedText>
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remover ${item.nome} dos coautores`}
            onPress={() => onChange(value.filter(outro => outro !== item))}
            style={styles.acao}
          >
            <ThemedText type="smallBold" themeColor="danger">
              Remover
            </ThemedText>
          </Pressable>
        </View>
      ))}
      <TextField
        label="Adicionar coautor"
        placeholder="Nome de uma pessoa ou entidade"
        value={busca}
        onChangeText={setBusca}
        autoCorrect={false}
      />
      {termo.length > 0 && termo.length < BUSCA_USUARIOS_MIN ? (
        <ThemedText type="small" themeColor="textSecondary">
          Digite pelo menos {BUSCA_USUARIOS_MIN} letras.
        </ThemedText>
      ) : null}
      {termo.length >= BUSCA_USUARIOS_MIN && usuarios.isFetching ? (
        <ThemedText type="small" themeColor="textSecondary">
          Buscando...
        </ThemedText>
      ) : null}
      {termo.length >= BUSCA_USUARIOS_MIN && !usuarios.isFetching && resultados.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Ninguém encontrado.
        </ThemedText>
      ) : null}
      {resultados.map(item => (
        <Pressable
          key={`${item.tipo}:${item.id}`}
          accessibilityRole="button"
          accessibilityLabel={`Adicionar ${item.nome} (${item.tipo === "entidade" ? "entidade" : "pessoa"})`}
          onPress={() => {
            onChange([...value, item]);
            setBusca("");
          }}
          style={[styles.linha, styles.acao, { borderColor: theme.border }, styles.resultado]}
        >
          <ThemedText style={styles.nome}>{item.nome}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {item.tipo === "entidade" ? "entidade" : "pessoa"}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  linha: {
    minHeight: MinTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  resultado: { borderWidth: 1 },
  nome: { flex: 1 },
  acao: { minHeight: MinTouchTarget, justifyContent: "center" },
});
