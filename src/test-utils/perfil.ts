import type { UsuarioPublico, Vinculo } from "@/types/usuario";

export function makeVinculo(overrides: Partial<Vinculo> = {}): Vinculo {
  return {
    id: "v1",
    entidade: { id: "e1", nome: "ARIA", slug: "aria", tipo: "LABORATORIO", urlFoto: null },
    papel: "MEMBRO",
    cargo: null,
    startedAt: "2025-03-01T00:00:00.000Z",
    endedAt: null,
    ...overrides,
  };
}

export function makeUsuarioPublico(overrides: Partial<UsuarioPublico> = {}): UsuarioPublico {
  return {
    id: "u1",
    nome: "Maria Lima",
    slug: "maria",
    eFacade: false,
    urlFotoPerfil: null,
    centro: { id: "c1", nome: "Centro de Informática", sigla: "CI" },
    curso: { id: "k1", nome: "Ciência da Computação" },
    ...overrides,
  };
}
