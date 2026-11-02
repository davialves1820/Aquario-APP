import type { Vaga } from "@/types/vaga";

export function makeVaga(overrides: Partial<Vaga> = {}): Vaga {
  const id = overrides.id ?? "v1";
  return {
    id,
    titulo: "Estágio em Desenvolvimento Web",
    descricao: "Desenvolvimento de **APIs** e telas.",
    tipoVaga: "ESTAGIO",
    areas: ["FrontEnd", "BackEnd"],
    criadoEm: "2026-11-01T12:00:00.000Z",
    dataFinalizacao: "2026-11-20T23:59:59.000Z",
    linkInscricao: "https://forms.example.com/inscricao",
    salario: "R$ 1.000",
    responsabilidades: ["Desenvolver telas"],
    requisitos: ["Saber React"],
    etapasProcesso: ["Entrevista"],
    entidade: {
      id: "e-aria",
      nome: "ARIA",
      slug: "aria",
      tipo: "LABORATORIO",
      urlFoto: "/api/content-images/entidades/assets/ARIA.png",
    },
    publicador: { nome: "Ana Souza" },
    ...overrides,
  };
}
