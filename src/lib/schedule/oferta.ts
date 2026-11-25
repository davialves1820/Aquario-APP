import type { SaciTurma } from "@/types/saci";

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * Turmas da oferta que casam com a busca (código, nome, docente, horário ou sala), em ordem
 * alfabética pelo nome. Sem texto, devolve todas.
 */
export function filtrarTurmas(turmas: SaciTurma[], busca: string): SaciTurma[] {
  const termo = semAcento(busca.trim());
  const filtradas = termo
    ? turmas.filter(turma =>
        [
          turma.codigo,
          turma.nome,
          turma.docente,
          turma.horario,
          `${turma.bloco} ${turma.sala}`,
        ].some(campo => semAcento(campo).includes(termo))
      )
    : turmas;
  return [...filtradas].sort(
    (a, b) =>
      semAcento(a.nome || a.codigo).localeCompare(semAcento(b.nome || b.codigo)) ||
      a.turma.localeCompare(b.turma)
  );
}
