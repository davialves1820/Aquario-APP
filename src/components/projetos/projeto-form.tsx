import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { CoAutoresPicker } from "@/components/projetos/coautores-picker";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useCapaProjeto } from "@/hooks/use-gestao-projetos";
import { resolveMediaUrl } from "@/lib/media";
import {
  LIMITES_PROJETO,
  STATUS_LABEL,
  validarProjeto,
  type ErrosProjeto,
  type ProjetoForm as ProjetoFormValues,
} from "@/lib/projetos/form-projeto";
import type { StatusProjeto } from "@/types/projeto";

const OPCOES_STATUS = (Object.keys(STATUS_LABEL) as StatusProjeto[]).map(value => ({
  value,
  label: STATUS_LABEL[value],
}));

export type ProjetoFormProps = {
  inicial: ProjetoFormValues;
  modo: "criar" | "editar";
  /** Perfil pessoal e entidades que o usuário administra. */
  opcoesPostarComo: SelectOption[];
  enviando: boolean;
  erroApi?: string;
  /** Devolve `true` quando salvou (aí a capa enviada deixa de ser temporária). */
  onSalvar: (form: ProjetoFormValues) => Promise<boolean>;
};

/** Formulário de projeto do site (criar e editar): texto, autores, links, período e capa. */
export function ProjetoForm({
  inicial,
  modo,
  opcoesPostarComo,
  enviando,
  erroApi,
  onSalvar,
}: ProjetoFormProps) {
  const [form, setForm] = useState(inicial);
  const [erros, setErros] = useState<ErrosProjeto>({});
  const capa = useCapaProjeto(inicial.urlImagem);
  const capaUri = resolveMediaUrl(capa.url);

  const campo = (chave: keyof ProjetoFormValues) => ({
    value: form[chave] as string,
    error: erros[chave],
    onChangeText: (valor: string) => setForm(atual => ({ ...atual, [chave]: valor })),
  });

  async function salvar() {
    const completo = { ...form, urlImagem: capa.url };
    const encontrados = validarProjeto(completo);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      return;
    }
    if (await onSalvar(completo)) {
      capa.confirmar();
    }
  }
  const temErros = Object.keys(erros).length > 0;

  return (
    <>
      <SelectField
        label="Publicando como"
        value={form.postarComo}
        options={opcoesPostarComo}
        onChange={value => setForm(atual => ({ ...atual, postarComo: value }))}
      />

      <View style={styles.bloco}>
        <ThemedText type="smallBold">Capa (opcional)</ThemedText>
        {capaUri ? (
          <Image
            source={capaUri}
            style={styles.capa}
            contentFit="cover"
            accessibilityIgnoresInvertColors
            accessibilityLabel="Capa do projeto"
          />
        ) : null}
        <FormMessage type="error" message={capa.erro} />
        <Button
          title={capa.url ? "Trocar capa" : "Escolher capa"}
          variant="secondary"
          loading={capa.enviando}
          onPress={() => void capa.escolher()}
        />
        {capa.url ? (
          <Button
            title="Remover capa"
            variant="ghost"
            disabled={capa.enviando}
            onPress={capa.remover}
          />
        ) : null}
      </View>

      <TextField
        label="Título"
        placeholder="Nome do projeto"
        maxLength={LIMITES_PROJETO.titulo}
        {...campo("titulo")}
      />
      <TextField
        label="Subtítulo (opcional)"
        placeholder="Uma frase sobre o projeto"
        maxLength={LIMITES_PROJETO.subtitulo}
        {...campo("subtitulo")}
      />
      <TextField
        label="Sobre o projeto (opcional)"
        placeholder="Objetivo, tecnologias, resultados... (aceita Markdown)"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("textContent")}
      />

      <View style={styles.linha}>
        <View style={styles.metade}>
          <TextField
            label="Início (MM/AAAA)"
            placeholder="03/2026"
            keyboardType="numbers-and-punctuation"
            maxLength={7}
            {...campo("dataInicio")}
          />
        </View>
        <View style={styles.metade}>
          <TextField
            label="Fim (MM/AAAA)"
            placeholder="Em andamento"
            keyboardType="numbers-and-punctuation"
            maxLength={7}
            {...campo("dataFim")}
          />
        </View>
      </View>

      <TextField
        label="Repositório (opcional)"
        placeholder="https://github.com/..."
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        {...campo("urlRepositorio")}
      />
      <TextField
        label="Demonstração (opcional)"
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        {...campo("urlDemo")}
      />
      <TextField
        label="Outro link (opcional)"
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        {...campo("urlOutro")}
      />
      <TextField
        label="Tags (separadas por vírgula)"
        placeholder="ia, visão computacional"
        autoCapitalize="none"
        {...campo("tags")}
      />

      <CoAutoresPicker
        value={form.coAutores}
        onChange={coAutores => setForm(atual => ({ ...atual, coAutores }))}
      />

      {modo === "editar" ? (
        <SelectField
          label="Situação"
          value={form.status}
          options={OPCOES_STATUS}
          onChange={value => setForm(atual => ({ ...atual, status: value as StatusProjeto }))}
        />
      ) : null}

      <FormMessage type="error" message={temErros ? "Revise os campos destacados." : erroApi} />
      <Button
        title={modo === "criar" ? "Publicar projeto" : "Salvar alterações"}
        loading={enviando}
        disabled={capa.enviando}
        onPress={() => void salvar()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Spacing.two },
  capa: { width: "100%", aspectRatio: 16 / 9, borderRadius: Radius.md },
  textoLongo: { minHeight: 160 },
  linha: { flexDirection: "row", gap: Spacing.two },
  metade: { flex: 1 },
});
