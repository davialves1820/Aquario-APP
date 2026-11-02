import { api } from "@/lib/api/api-client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { SearchResponse } from "@/types/search";

/** A API só busca a partir de 3 caracteres (abaixo disso responde vazio). */
export const REMOTE_MIN_LENGTH = 3;

export const searchService = {
  search: (query: string, signal?: AbortSignal): Promise<SearchResponse> =>
    api.get<SearchResponse>(ENDPOINTS.SEARCH_QUERY(query, 5), { auth: false, signal }),
};
