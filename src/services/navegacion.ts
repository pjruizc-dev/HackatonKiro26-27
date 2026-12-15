const ID_VALIDO = /^[a-z0-9-]{1,64}$/;

/**
 * Devuelve la vista indicada por un hash de URL (con o sin '#') si coincide con
 * uno de los ids conocidos; en cualquier otro caso devuelve `porDefecto`.
 */
export function vistaDesdeHash(hash: string, ids: string[], porDefecto: string): string {
  const id = hash.startsWith('#') ? hash.slice(1) : hash;
  return ID_VALIDO.test(id) && ids.includes(id) ? id : porDefecto;
}
