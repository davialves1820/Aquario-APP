import type { SaciAlocacao, SaciCenterResponse } from "@/types/saci";

const SACI_URL = "https://sa.ci.ufpb.br/api/paas/center";
const TIMEOUT_MS = 5000;

/**
 * Converte a resposta do SACI na lista de turmas com sala. Lança se a resposta não for
 * a oferta publicada do centro pedido.
 */
export function parseSaciAlocacao(data: SaciCenterResponse, centroSigla: string): SaciAlocacao {
  const blocos = data?.solution?.solution;
  if (
    data?.sigla?.trim().toUpperCase() !== centroSigla.trim().toUpperCase() ||
    data.status !== "published" ||
    !Array.isArray(blocos)
  ) {
    throw new Error("Oferta do SACI inválida ou não publicada");
  }
  return {
    semestre: data.description?.match(/\b(20\d{2}\.[1-4])\b/)?.[1] ?? "",
    turmas: blocos.flatMap(sala =>
      (sala.classes ?? []).map(turma => ({
        ...turma,
        nome: turma.nome?.trim() ?? "",
        docente: turma.docente?.trim() ?? "",
        bloco: sala.bloco,
        sala: sala.nome,
      }))
    ),
  };
}

export const saciService = {
  /** Oferta publicada do centro. Endpoint público, por isso sem o token da sessão. */
  getAlocacao: async (centroSigla: string): Promise<SaciAlocacao> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${SACI_URL}?id=${encodeURIComponent(centroSigla)}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`SACI indisponível (${response.status})`);
      }
      return parseSaciAlocacao((await response.json()) as SaciCenterResponse, centroSigla);
    } finally {
      clearTimeout(timeout);
    }
  },
};
