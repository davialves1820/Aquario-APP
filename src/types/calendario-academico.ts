/** Categorias de `EventoCalendario` (enum `CategoriaEvento` do backend). */
export type CategoriaEvento =
  | "MATRICULA_INGRESSANTES"
  | "MATRICULA_VETERANOS"
  | "REMATRICULA"
  | "MATRICULA_EXTRAORDINARIA"
  | "PONTO_FACULTATIVO"
  | "FERIADO"
  | "EXAMES_FINAIS"
  | "REGISTRO_MEDIAS_FINAIS"
  | "COLACAO_DE_GRAU"
  | "INICIO_PERIODO_LETIVO"
  | "TERMINO_PERIODO_LETIVO"
  | "OUTRA";

export type EventoCalendario = {
  id: string;
  descricao: string;
  /** ISO 8601; datas de calendário gravadas à meia-noite de Brasília (03:00Z). */
  dataInicio: string;
  dataFim: string;
  categoria: CategoriaEvento;
  semestreId: string;
};

/** Item de `GET /calendario-academico`. */
export type SemestreLetivo = {
  id: string;
  /** Ex.: `2026.2`. */
  nome: string;
  dataInicio: string;
  dataFim: string;
};

/** Resposta de `GET /calendario-academico/[id]`. */
export type SemestreComEventos = SemestreLetivo & {
  eventos: EventoCalendario[];
};
