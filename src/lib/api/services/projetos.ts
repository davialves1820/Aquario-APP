import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { FotoSelecionada } from "@/lib/api/services/perfil";
import type { AutorPayload, NovoProjetoPayload, ProjetoCampos } from "@/lib/projetos/form-projeto";
import type { Projeto, ProjetosPage } from "@/types/projeto";
import type { UsuarioPublico } from "@/types/usuario";

export type CatalogoParams = {
  page: number;
  limit: number;
  orderBy: string;
  order: "asc" | "desc";
  search?: string;
  tipoEntidade?: string;
};

export const projetosService = {
  /** Página do catálogo de projetos publicados (rota pública). */
  catalogo: (params: CatalogoParams): Promise<ProjetosPage> =>
    api.get<ProjetosPage>(ENDPOINTS.PROJETOS_CATALOGO(params), { auth: false }),

  criar: (payload: NovoProjetoPayload): Promise<Projeto> =>
    api.post<Projeto>(ENDPOINTS.PROJETOS_CRIAR, payload),

  atualizar: (slug: string, campos: ProjetoCampos): Promise<Projeto> =>
    api.patch<Projeto>(ENDPOINTS.PROJETO(slug), campos),

  atualizarAutores: (slug: string, autores: AutorPayload[]): Promise<unknown> =>
    api.put(ENDPOINTS.PROJETO_AUTORES(slug), { autores }),

  /** Sobe a capa (até 5 MB; JPEG, PNG, WebP ou GIF) e devolve a URL para salvar no projeto. */
  async enviarCapa(imagem: FotoSelecionada): Promise<string> {
    const formData = new FormData();
    formData.append("file", {
      uri: imagem.uri,
      name: imagem.nome,
      type: imagem.mimeType,
    } as unknown as Blob);
    const { url } = await api.post<{ url: string }>(ENDPOINTS.UPLOAD_CAPA_PROJETO, undefined, {
      formData,
    });
    return url;
  },

  /** Apaga uma capa enviada nesta sessão e não salva (a API só deixa apagar as próprias). */
  removerCapa: (url: string): Promise<unknown> => api.delete(ENDPOINTS.REMOVER_CAPA_PROJETO(url)),

  buscarUsuarios: async (query: string): Promise<UsuarioPublico[]> => {
    const { users } = await api.get<{ users: UsuarioPublico[] }>(
      ENDPOINTS.USUARIOS_BUSCA(query, 10)
    );
    return users;
  },
};
