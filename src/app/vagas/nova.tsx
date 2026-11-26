import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { MinTouchTarget, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useCriarVaga, useEntidadesGerenciaveis } from "@/hooks/use-vagas";
import { getErrorMessage } from "@/lib/api/api-error";
import {
  AREAS_VAGA,
  FORM_VAZIO,
  LIMITES_VAGA,
  toPayload,
  validarVaga,
  type ErrosVaga,
  type NovaVagaForm,
} from "@/lib/vagas/nova-vaga";
import { TIPO_VAGA_LABEL } from "@/lib/vagas/vagas";
import type { TipoVaga } from "@/types/vaga";

const OPCOES_TIPO = (Object.keys(TIPO_VAGA_LABEL) as TipoVaga[]).map(value => ({
  value,
  label: TIPO_VAGA_LABEL[value],
}));

function Areas({
  selecionadas,
  onChange,
}: {
  selecionadas: string[];
  onChange: (v: string[]) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.bloco}>
      <ThemedText type="smallBold">Áreas (opcional)</ThemedText>
      <View style={styles.chips}>
        {AREAS_VAGA.map(area => {
          const ativa = selecionadas.includes(area);
          return (
            <Pressable
              key={area}
              accessibilityRole="checkbox"
              accessibilityLabel={area}
              accessibilityState={{ checked: ativa }}
              onPress={() =>
                onChange(
                  ativa ? selecionadas.filter(item => item !== area) : [...selecionadas, area]
                )
              }
              style={[
                styles.chip,
                { borderColor: theme.primary },
                ativa && { backgroundColor: theme.primary },
              ]}
            >
              <ThemedText
                type="smallBold"
                style={{ color: ativa ? theme.primaryForeground : theme.primary }}
              >
                {area}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function NovaVagaScreen() {
  const { entidades, isPending } = useEntidadesGerenciaveis();
  const criar = useCriarVaga();
  const [form, setForm] = useState<NovaVagaForm>(FORM_VAZIO);
  const [erros, setErros] = useState<ErrosVaga>({});

  // Com uma entidade só, ela já vem escolhida (como no site).
  const entidadeId = form.entidadeId || (entidades.length === 1 ? (entidades[0]?.id ?? "") : "");
  const campo = <K extends keyof NovaVagaForm>(chave: K) => ({
    value: form[chave] as string,
    error: erros[chave],
    onChangeText: (valor: string) => setForm(atual => ({ ...atual, [chave]: valor })),
  });

  if (isPending) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">Carregando...</ThemedText>
      </Screen>
    );
  }

  if (entidades.length === 0) {
    return (
      <Screen edges={[]}>
        <ThemedText>
          Só administradores de uma entidade podem divulgar vagas por ela. Peça a um administrador
          da sua entidade para mudar o seu papel no site do Aquário.
        </ThemedText>
        <Button title="Voltar para as vagas" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const publicar = () => {
    const preenchido = { ...form, entidadeId };
    const encontrados = validarVaga(preenchido);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      return;
    }
    criar.mutate(toPayload(preenchido), {
      onSuccess: vaga => router.replace({ pathname: "/vagas/[id]", params: { id: vaga.id } }),
    });
  };
  const temErros = Object.keys(erros).length > 0;

  return (
    <Screen edges={[]}>
      <ThemedText>
        Preencha as informações abaixo para publicar uma oportunidade no mural. A vaga aparece para
        todos até a data de finalização.
      </ThemedText>

      <SelectField
        label="Entidade"
        value={entidadeId}
        options={entidades.map(item => ({ value: item.id, label: item.nome }))}
        onChange={value => setForm(atual => ({ ...atual, entidadeId: value }))}
        placeholder="Selecione a entidade"
        error={erros.entidadeId}
      />
      <TextField
        label="Título da vaga"
        placeholder="Ex.: Desenvolvedor Frontend Jr."
        maxLength={LIMITES_VAGA.titulo}
        {...campo("titulo")}
      />
      <SelectField
        label="Tipo de vaga"
        value={form.tipoVaga}
        options={OPCOES_TIPO}
        onChange={value => setForm(atual => ({ ...atual, tipoVaga: value as TipoVaga }))}
        placeholder="Selecione o tipo"
        error={erros.tipoVaga}
      />
      <Areas
        selecionadas={form.areas}
        onChange={areas => setForm(atual => ({ ...atual, areas }))}
      />
      <TextField
        label="Link para inscrição"
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        {...campo("linkInscricao")}
      />
      <TextField
        label="Inscrições até (DD/MM/AAAA)"
        placeholder="31/12/2026"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        {...campo("dataFinalizacao")}
      />
      <TextField
        label="Descrição"
        placeholder="O que a pessoa vai fazer, carga horária, formato... (aceita Markdown)"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        maxLength={LIMITES_VAGA.descricao}
        {...campo("descricao")}
      />

      <ThemedText type="subtitle">Detalhes opcionais</ThemedText>
      <TextField label="Salário ou bolsa" placeholder="Ex.: R$ 1.200" {...campo("salario")} />
      <TextField
        label="Responsabilidades (uma por linha)"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("responsabilidades")}
      />
      <TextField
        label="Requisitos (um por linha)"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("requisitos")}
      />
      <TextField
        label="Etapas do processo (uma por linha)"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("etapasProcesso")}
      />
      <TextField
        label="Sobre a entidade ou empresa"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("sobreEmpresa")}
      />
      <TextField
        label="Informações adicionais"
        multiline
        textAlignVertical="top"
        style={styles.textoLongo}
        {...campo("informacoesAdicionais")}
      />

      <FormMessage
        type="error"
        message={
          temErros
            ? "Revise os campos destacados."
            : criar.isError
              ? getErrorMessage(criar.error, "Não foi possível publicar a vaga.")
              : undefined
        }
      />
      <Button title="Publicar vaga" loading={criar.isPending} onPress={publicar} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Spacing.one },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: MinTouchTarget,
    justifyContent: "center",
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
  textoLongo: { minHeight: 120 },
});
