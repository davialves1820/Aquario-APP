import * as WebBrowser from "expo-web-browser";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { ThemedText } from "@/components/ui/themed-text";
import { SIGAA_SITE_URL } from "@/constants/app";
import { Radius, Spacing } from "@/constants/theme";
import { useDadosAcademicos } from "@/hooks/use-dados-academicos";
import { useTheme } from "@/hooks/use-theme";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import {
  agruparNotas,
  formatarCra,
  formatarSincronizacao,
  listarPrazos,
} from "@/lib/sigaa/academico";
import type { SigaaNota, SigaaProgresso } from "@/types/sigaa";

function Card({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
    >
      {children}
    </View>
  );
}

function BarraProgresso({ item }: { item: SigaaProgresso }) {
  const theme = useTheme();
  const percentual = Math.round(item.completedPercent);
  return (
    <View
      style={styles.progress}
      accessible
      accessibilityLabel={`${item.description}: ${item.completedHours} de ${item.totalHours} horas, ${percentual}%`}
    >
      <View style={styles.progressHeader}>
        <ThemedText type="small" style={styles.flex}>
          {item.description}
        </ThemedText>
        <ThemedText type="smallBold">{percentual}%</ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: theme.border }]}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, Math.max(0, percentual))}%`, backgroundColor: theme.primary },
          ]}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {item.completedHours} de {item.totalHours} h · faltam {item.remainingHours} h
      </ThemedText>
    </View>
  );
}

function LinhaNota({ nota }: { nota: SigaaNota }) {
  const detalhes = [
    nota.units.length > 0 ? `Unidades: ${nota.units.join(" · ")}` : null,
    nota.exam ? `Final: ${nota.exam}` : null,
    nota.result ? `Média: ${nota.result}` : null,
    nota.absences ? `Faltas: ${nota.absences}` : null,
  ].filter(Boolean);
  return (
    <View style={styles.nota}>
      <ThemedText type="smallBold">{nota.discipline}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {[nota.code, nota.status].filter(Boolean).join(" · ")}
      </ThemedText>
      {detalhes.length > 0 ? <ThemedText type="small">{detalhes.join(" · ")}</ThemedText> : null}
    </View>
  );
}

export default function DadosAcademicosScreen() {
  const { data, snapshot, conectado, isPending, isError, error, refetch } = useDadosAcademicos();
  const notas = useMemo(() => agruparNotas(snapshot?.payload.grades ?? []), [snapshot]);
  const prazos = useMemo(() => listarPrazos(snapshot?.payload.classes ?? []), [snapshot]);

  async function abrirSite() {
    await WebBrowser.openBrowserAsync(SIGAA_SITE_URL);
    void refetch();
  }

  const botaoSite = (
    <Button
      title={snapshot ? "Sincronizar ou gerenciar no site" : "Conectar o SIGAA no site"}
      variant={snapshot ? "secondary" : "primary"}
      accessibilityHint="Abre o site do Aquário no navegador"
      onPress={() => void abrirSite()}
    />
  );

  if (isPending) {
    return (
      <Screen edges={[]}>
        <ThemedText themeColor="textSecondary">Carregando dados acadêmicos...</ThemedText>
      </Screen>
    );
  }

  // Site ainda sem a rota: o 404 do servidor não traz mensagem, e tentar de novo não resolve.
  if (!data && isApiError(error) && error.status === 404) {
    return (
      <Screen edges={[]}>
        <ThemedText type="subtitle">Dados acadêmicos ainda não disponíveis</ThemedText>
        <ThemedText themeColor="textSecondary">
          O servidor do Aquário ainda não publicou a integração com o SIGAA. Seu CRA, suas notas e
          os prazos aparecem aqui assim que ela estiver no ar.
        </ThemedText>
      </Screen>
    );
  }

  if (isError && !data) {
    return (
      <Screen edges={[]}>
        <FormMessage
          type="error"
          message={getErrorMessage(error, "Não foi possível carregar seus dados acadêmicos.")}
        />
        <Button title="Tentar novamente" onPress={() => void refetch()} />
      </Screen>
    );
  }

  if (!snapshot) {
    return (
      <Screen edges={[]}>
        <ThemedText type="subtitle">
          {conectado ? "Sincronização pendente" : "SIGAA não conectado"}
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          {conectado
            ? "Sua conta está conectada, mas ainda não há dados sincronizados. Sincronize pelo site para ver CRA, notas e prazos aqui."
            : "Conecte o SIGAA pelo site do Aquário para ver aqui seu CRA, o progresso no curso, as notas e os prazos das turmas."}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          A conexão é feita no site, pelo fluxo seguro do Aquário. O app nunca pede nem guarda a sua
          senha do SIGAA.
        </ThemedText>
        {botaoSite}
      </Screen>
    );
  }

  const { curriculum, identity } = snapshot.payload;
  const cra = formatarCra(curriculum.cra.value);

  return (
    <Screen edges={[]}>
      <ThemedText type="small" themeColor="textSecondary">
        Sincronizado em {formatarSincronizacao(snapshot.synchronizedAt)}
        {identity.sourceSemester ? ` · ${identity.sourceSemester}` : ""}
      </ThemedText>

      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          CRA
        </ThemedText>
        <ThemedText type="title" accessibilityLabel={`CRA ${cra ?? "não informado"}`}>
          {cra ?? "—"}
        </ThemedText>
        {identity.sourceCourse ? (
          <ThemedText type="small" themeColor="textSecondary">
            {identity.sourceCourse} · currículo {curriculum.code}
          </ThemedText>
        ) : null}
        {curriculum.maximumCompletionTerm ? (
          <ThemedText type="small" themeColor="textSecondary">
            Prazo máximo para concluir: {curriculum.maximumCompletionTerm}
          </ThemedText>
        ) : null}
      </Card>

      {curriculum.progress.length > 0 ? (
        <>
          <ThemedText type="subtitle">Progresso no curso</ThemedText>
          <Card>
            {curriculum.progress.map(item => (
              <BarraProgresso key={item.description} item={item} />
            ))}
          </Card>
        </>
      ) : null}

      {prazos.length > 0 ? (
        <>
          <ThemedText type="subtitle">Prazos das turmas</ThemedText>
          <Card>
            {prazos.map(prazo => (
              <View key={`${prazo.turma}-${prazo.id}`} style={styles.nota}>
                <ThemedText type="smallBold">{prazo.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {prazo.turma} · {prazo.date}
                </ThemedText>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {notas.length > 0 ? (
        <>
          <ThemedText type="subtitle">Notas</ThemedText>
          {notas.map(grupo => (
            <Card key={grupo.semestre}>
              <ThemedText type="smallBold" themeColor="accent">
                {grupo.semestre}
              </ThemedText>
              {grupo.notas.map(nota => (
                <LinhaNota key={`${nota.semester}-${nota.code}`} nota={nota} />
              ))}
            </Card>
          ))}
        </>
      ) : null}

      {botaoSite}
      <ThemedText type="small" themeColor="textSecondary">
        Notas e CRA não ficam salvos no aparelho: sem internet, esta tela não abre.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  progress: { gap: Spacing.one },
  progressHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  track: { height: 8, borderRadius: Radius.full, overflow: "hidden" },
  fill: { height: 8, borderRadius: Radius.full },
  nota: { gap: Spacing.half },
});
