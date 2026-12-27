import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { Usuario, UsuarioPublico, Vinculo } from "@/types/usuario";

export type FotoSelecionada = { uri: string; mimeType: string; nome: string };

export type NovoVinculoInput = { entidadeId: string; startedAt: string; endedAt?: string | null };

export type EditarPerfilInput = { nome?: string; cursoId?: string };

export const perfilService = {
  /** Corrige o nome ou troca de curso (o centro acompanha o curso); devolve o usuário. */
  editar: (input: EditarPerfilInput): Promise<Usuario> =>
    api.patch<Usuario>(ENDPOINTS.USUARIO_ME, input),

  /** Envia a nova foto (multipart, campo `file`); o backend troca a foto e devolve o usuário. */
  enviarFoto: (foto: FotoSelecionada): Promise<Usuario> => {
    const formData = new FormData();
    // No React Native, um arquivo local é enviado como { uri, name, type }.
    formData.append("file", {
      uri: foto.uri,
      name: foto.nome,
      type: foto.mimeType,
    } as unknown as Blob);
    return api.post<Usuario>(ENDPOINTS.UPLOAD_FOTO, undefined, { formData });
  },

  removerFoto: (): Promise<Usuario> => api.delete<Usuario>(ENDPOINTS.USUARIO_FOTO_ME),

  meusVinculos: (): Promise<Vinculo[]> => api.get<Vinculo[]>(ENDPOINTS.USUARIO_VINCULOS_ME),

  adicionarVinculo: (input: NovoVinculoInput): Promise<unknown> =>
    api.post(ENDPOINTS.USUARIO_VINCULOS_ME, { ...input, papel: "MEMBRO" }),

  encerrarVinculo: (id: string, endedAt: string): Promise<unknown> =>
    api.put(ENDPOINTS.USUARIO_VINCULO_ME(id), { endedAt }),

  removerVinculo: (id: string): Promise<unknown> => api.delete(ENDPOINTS.USUARIO_VINCULO_ME(id)),

  porSlug: (slug: string): Promise<UsuarioPublico> =>
    api.get<UsuarioPublico>(ENDPOINTS.USUARIO_BY_SLUG(slug), { auth: false }),

  vinculosDoUsuario: (id: string): Promise<Vinculo[]> =>
    api.get<Vinculo[]>(ENDPOINTS.USUARIO_VINCULOS(id), { auth: false }),
};
