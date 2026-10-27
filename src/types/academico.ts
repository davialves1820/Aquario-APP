/** Respostas de `GET /centros` e `GET /centros/[id]/cursos`. */
export type Centro = {
  id: string;
  nome: string;
  sigla: string;
  campusId: string;
};

export type Curso = {
  id: string;
  nome: string;
  centroId: string;
};
