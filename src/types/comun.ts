/** Resultado de una operación que puede fallar. El error va siempre en español. */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: string };
