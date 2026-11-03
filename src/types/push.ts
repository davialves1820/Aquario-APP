/** Espelha `src/lib/shared/push/push.ts` do repositório web. */
export type PushCategoria = "prazos" | "vagas" | "entidades";

export type PushPreferencias = Record<PushCategoria, boolean>;

/** Resposta de `GET`/`PUT /usuarios/me/push-dispositivos`. */
export type PushDispositivo = { registrado: boolean; preferencias: PushPreferencias };
