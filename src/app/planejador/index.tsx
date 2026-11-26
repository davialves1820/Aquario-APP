import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import { DisciplinaPrioridadeRow } from "@/components/planejador/disciplina-prioridade-row";
import { DisponibilidadeGrid } from "@/components/planejador/disponibilidade-grid";
import { SolucaoCard } from "@/components/planejador/solucao-card";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { FormMessage } from "@/components/ui/form-message";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { Spacing } from "@/constants/theme";
import { useCalendarioAcademico } from "@/hooks/use-calendario-academico";
import { useEditarDisciplinas } from "@/hooks/use-editar-disciplinas";
import { usePlanejadorDados } from "@/hooks/use-planejador";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { groupPlannerExclusions } from "@/lib/planejador/planner/exclusion-groups";
import { solvePlanner } from "@/lib/planejador/planner/solver";
import {
  emptyDraft,
  type PlannerResult,
  type PlannerSettings,
  type PlannerSolution,
} from "@/lib/planejador/planner/types";
import { janelasIndisponiveis } from "@/lib/planejamento/disponibilidade";
import {
  disciplinasComOferta,
  montarEntrada,
  selecoesParaGrade,
  semestresParaPlanejar,
  type Prioridade,
} from "@/lib/planejamento/entrada";

const MAX_OPCOES = 10;
const OPCOES_QUANTIDADE = [3, 4, 5, 6, 7, 8].map(n => ({ value: String(n), label: String(n) }));
const OPCOES_CARGA = [0, 120, 180, 240, 300, 360].map(h => ({ value: String(h), label: `${h} h` }));
const OPCOES_MODO: { value: PlannerSettings["mode"]; label: string }[] = [
  { value: "priorities", label: "Prioridades" },
  { value: "days", label: "Menos dias" },
  { value: "gaps", label: "Menos janelas" },
];
const OPCOES_RESERVA = [
  { value: "reserva", label: "Só com reserva para meu curso" },
  { value: "todas", label: "Todas as turmas" },
];

type Mensagem = { type: "success" | "error"; text: string };

/** Planejador de matrícula: mesmas regras e mesmo solver do site, com interface para celular. */
export default function PlanejadorScreen() {
  const [cursoEscolhido, setCursoId] = useState<string | null>(null);
  const [semestreEscolhido, setSemestre] = useState<string | null>(null);
  const dados = usePlanejadorDados(cursoEscolhido, semestreEscolhido);
  const { cursoId, semestre } = dados;
  const { semestre: semestreLetivo } = useCalendarioAcademico();
  const { adicionarVarias, isSaving } = useEditarDisciplinas();

  const [prioridades, setPrioridades] = useState<Record<string, Prioridade>>({});
  const [bloqueadas, setBloqueadas] = useState<Set<string>>(new Set());
  const [ajustes, setAjustes] = useState<Partial<PlannerSettings>>({});
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<PlannerResult | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem>();

  // Limites como no site: os do rascunho vazio, ajustados pela carga da instituição (SIGAA),
  // e por cima o que a pessoa escolheu nesta tela.
  const cargaInstitucional = dados.snapshot?.curriculum.semesterWorkload;
  const settings = useMemo<PlannerSettings>(() => {
    const base = emptyDraft(semestre ?? dados.semestrePadrao).settings;
    const { minimum = null, maximum = null } = cargaInstitucional ?? {};
    const institucional = cargaInstitucional
      ? {
          minWorkload: minimum ?? Math.min(base.minWorkload, maximum ?? Infinity),
          maxWorkload: maximum ?? Math.max(base.maxWorkload, minimum ?? 0),
        }
      : {};
    return { ...base, ...institucional, ...ajustes };
  }, [semestre, dados.semestrePadrao, cargaInstitucional, ajustes]);

  const ofertasData = dados.ofertas.data?.offers;
  const ofertas = useMemo(() => ofertasData ?? [], [ofertasData]);
  const disciplinas = useMemo(
    () => disciplinasComOferta(dados.academico.goals, ofertas, dados.academico.completedCodes),
    [dados.academico.goals, ofertas, dados.academico.completedCodes]
  );
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return termo
      ? disciplinas.filter(
          d => d.name.toLowerCase().includes(termo) || d.code.toLowerCase().includes(termo)
        )
      : disciplinas;
  }, [disciplinas, busca]);

  const invalidar = () => {
    setResultado(null);
    setMensagem(undefined);
  };
  const mudarPrioridade = useCallback((codigo: string, prioridade: Prioridade) => {
    setPrioridades(atual => ({ ...atual, [codigo]: prioridade }));
    setResultado(null);
  }, []);
  const alternarCelula = (chave: string) => {
    setBloqueadas(atual => {
      const proxima = new Set(atual);
      if (proxima.has(chave)) {
        proxima.delete(chave);
      } else {
        proxima.add(chave);
      }
      return proxima;
    });
    invalidar();
  };
  const mudarSettings = (mudanca: Partial<PlannerSettings>) => {
    setAjustes(atual => ({ ...atual, ...mudanca }));
    invalidar();
  };

  function calcular() {
    if (!cursoId || !semestre) {
      setMensagem({ type: "error", text: "Escolha o curso e o semestre." });
      return;
    }
    setMensagem(undefined);
    setCalculando(true);
    const entrada = montarEntrada({
      semester: semestre,
      courseId: cursoId,
      goals: dados.academico.goals,
      prioridades,
      offers: ofertas,
      janelas: janelasIndisponiveis(bloqueadas),
      settings,
      completedCodes: dados.academico.completedCodes,
      institutionalWorkload: cargaInstitucional,
    });
    // O solver roda até 1,5 s na thread de JS: deixa o indicador aparecer antes.
    setTimeout(() => {
      try {
        setResultado(solvePlanner(entrada));
      } catch (error) {
        setMensagem({
          type: "error",
          text: error instanceof Error ? error.message : "Não foi possível calcular.",
        });
      } finally {
        setCalculando(false);
      }
    }, 50);
  }

  const podeUsar = !!semestreLetivo && semestreLetivo.nome === semestre;
  function usar(solucao: PlannerSolution) {
    Alert.alert(
      "Usar esta opção?",
      "As turmas desta opção entram em Minhas Disciplinas, no lugar das turmas das mesmas disciplinas.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Usar",
          onPress: () => {
            adicionarVarias(selecoesParaGrade(solucao)).then(
              resposta => {
                const puladas = resposta.skippedCodigos ?? [];
                setMensagem(
                  puladas.length
                    ? {
                        type: "error",
                        text: `Salvo, mas ${puladas.join(", ")} não está cadastrada no Aquário.`,
                      }
                    : { type: "success", text: "Turmas salvas em Minhas Disciplinas." }
                );
              },
              error =>
                setMensagem({
                  type: "error",
                  text: getErrorMessage(error, "Não foi possível salvar. Verifique sua conexão."),
                })
            );
          },
        },
      ]
    );
  }

  if (isApiError(dados.cursos.error) && dados.cursos.error.status === 404) {
    return (
      <Screen edges={[]}>
        <ThemedText type="subtitle">Planejador ainda não disponível</ThemedText>
        <ThemedText themeColor="textSecondary">
          O servidor do Aquário ainda não publicou o planejador de matrícula. Ele aparece aqui assim
          que estiver no ar.
        </ThemedText>
      </Screen>
    );
  }

  const opcoesCurso = (dados.cursos.data ?? []).map(curso => ({
    value: curso.id,
    label: `${curso.name} · ${curso.campus}${curso.modality === "A Distância" ? " (EaD)" : ""}`,
  }));
  const opcoesSemestre = semestresParaPlanejar(dados.semestrePadrao).map(value => ({
    value,
    label: value,
  }));
  const exclusoes = resultado ? groupPlannerExclusions(resultado, resultado.solutions[0]) : [];

  return (
    <Screen edges={[]}>
      <ThemedText themeColor="textSecondary">
        Escolha as prioridades e os horários livres: o planejador monta combinações de turmas sem
        conflito, com as mesmas regras do site.
      </ThemedText>

      {dados.carregandoBase ? (
        <ThemedText themeColor="textSecondary">Carregando seu histórico e a grade...</ThemedText>
      ) : null}
      {dados.cursos.isError ? (
        <FormMessage
          type="error"
          message={getErrorMessage(dados.cursos.error, "Não foi possível carregar os cursos.")}
        />
      ) : null}
      {!dados.sigaa.conectado && !dados.sigaa.isPending ? (
        <ThemedText type="small" themeColor="textSecondary">
          Sem o SIGAA conectado, o planejador usa a grade do curso e suas marcações manuais.
        </ThemedText>
      ) : null}

      <SelectField
        label="Curso (consulta pública do SIGAA)"
        value={cursoId ?? ""}
        options={opcoesCurso}
        onChange={value => {
          setCursoId(value);
          invalidar();
        }}
        placeholder={dados.cursos.isPending ? "Carregando..." : "Selecione o curso"}
        disabled={dados.cursos.isPending}
      />
      <ThemedText type="smallBold">Semestre</ThemedText>
      <FilterChips
        options={opcoesSemestre}
        selected={semestre}
        onSelect={value => {
          setSemestre(value ?? dados.semestrePadrao);
          invalidar();
        }}
      />

      {dados.ofertas.isFetching ? (
        <View style={styles.row}>
          <ActivityIndicator />
          <ThemedText themeColor="textSecondary">Consultando a oferta no SIGAA...</ThemedText>
        </View>
      ) : null}
      {dados.ofertas.isError ? (
        <>
          <FormMessage
            type="error"
            message={getErrorMessage(dados.ofertas.error, "Não foi possível consultar a oferta.")}
          />
          <Button title="Tentar novamente" onPress={() => void dados.ofertas.refetch()} />
        </>
      ) : null}
      {dados.ofertas.data ? (
        <ThemedText type="small" themeColor="textSecondary">
          {ofertas.length === 0
            ? `Nenhuma turma publicada para ${semestre} ainda.`
            : `${ofertas.length} turmas ofertadas · ${disciplinas.length} disciplinas que você pode cursar`}
        </ThemedText>
      ) : null}

      {disciplinas.length > 0 ? (
        <>
          <ThemedText type="subtitle">Prioridades</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Obrigatória entra sempre; Alta tem preferência; Excluir deixa de fora.
          </ThemedText>
          <TextField
            label="Filtrar disciplinas"
            placeholder="Nome ou código"
            value={busca}
            onChangeText={setBusca}
            autoCorrect={false}
          />
          {visiveis.map(disciplina => (
            <DisciplinaPrioridadeRow
              key={disciplina.code}
              disciplina={disciplina}
              prioridade={prioridades[disciplina.code] ?? "optional"}
              onMudar={mudarPrioridade}
            />
          ))}

          <ThemedText type="subtitle">Horários indisponíveis</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Toque nos turnos em que você não pode ter aula.
          </ThemedText>
          <DisponibilidadeGrid bloqueadas={bloqueadas} onAlternar={alternarCelula} />

          <ThemedText type="subtitle">Preferências</ThemedText>
          <ThemedText type="smallBold">Máximo de disciplinas</ThemedText>
          <FilterChips
            options={OPCOES_QUANTIDADE}
            selected={String(settings.maxClasses)}
            onSelect={value => value && mudarSettings({ maxClasses: Number(value) })}
          />
          <ThemedText type="smallBold">Carga horária mínima</ThemedText>
          <FilterChips
            options={OPCOES_CARGA}
            selected={String(settings.minWorkload)}
            onSelect={value => value !== null && mudarSettings({ minWorkload: Number(value) })}
          />
          <ThemedText type="smallBold">Priorizar</ThemedText>
          <FilterChips
            options={OPCOES_MODO}
            selected={settings.mode}
            onSelect={value => value && mudarSettings({ mode: value })}
          />
          <ThemedText type="smallBold">Turmas</ThemedText>
          <FilterChips
            options={OPCOES_RESERVA}
            selected={settings.reservationMode === "only" ? "reserva" : "todas"}
            onSelect={value =>
              mudarSettings(
                value === "todas"
                  ? { reservationMode: "prefer", allowWithoutReservation: true }
                  : { reservationMode: "only", allowWithoutReservation: false }
              )
            }
          />

          <Button title="Calcular combinações" onPress={calcular} loading={calculando} />
        </>
      ) : null}

      {mensagem ? <FormMessage type={mensagem.type} message={mensagem.text} /> : null}

      {resultado ? (
        <View style={styles.results} accessibilityLiveRegion="polite">
          <ThemedText type="subtitle">
            {resultado.solutions.length === 0
              ? "Nenhuma combinação"
              : `${Math.min(resultado.solutions.length, MAX_OPCOES)} melhores opções`}
          </ThemedText>
          {resultado.solutions.length === 0 || resultado.limited ? (
            <ThemedText type="small" themeColor="textSecondary">
              {resultado.message}
            </ThemedText>
          ) : null}
          {!podeUsar && resultado.solutions.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Para salvar uma opção em Minhas Disciplinas, planeje o semestre letivo atual
              {semestreLetivo ? ` (${semestreLetivo.nome})` : ""}.
            </ThemedText>
          ) : null}
          {resultado.solutions.slice(0, MAX_OPCOES).map((solucao, indice) => (
            <SolucaoCard
              key={solucao.id}
              solucao={solucao}
              indice={indice}
              onUsar={podeUsar ? usar : undefined}
              disabled={isSaving}
            />
          ))}
          {exclusoes.length > 0 ? (
            <>
              <ThemedText type="subtitle">Por que algumas ficaram de fora</ThemedText>
              {exclusoes.map(grupo => (
                <View key={grupo.reason} style={styles.exclusao}>
                  <ThemedText type="smallBold">{grupo.reason}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {grupo.items
                      .map(item => (item.detail ? `${item.name} (${item.detail})` : item.name))
                      .join(" · ")}
                  </ThemedText>
                </View>
              ))}
            </>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  results: { gap: Spacing.three },
  exclusao: { gap: Spacing.half },
});
