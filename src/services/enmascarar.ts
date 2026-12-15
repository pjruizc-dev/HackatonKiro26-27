/** '*****' + últimos 4 caracteres del NIF. */
export function enmascararNif(nif: string): string {
  return '*****' + nif.slice(-4);
}
