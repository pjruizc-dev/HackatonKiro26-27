/**
 * Convierte un importe escrito por el usuario a número; devuelve NaN si no es válido.
 *
 * Reglas:
 * - Si hay coma, la coma es el decimal y los puntos son separadores de miles
 *   ("1.250,50" → 1250.5, "12,50" → 12.5).
 * - Sin coma y con un solo punto seguido de 1 o 2 dígitos, el punto es decimal
 *   ("1.5" → 1.5, "12.50" → 12.5).
 * - Sin coma, si el punto va seguido de exactamente 3 dígitos (o hay varios puntos
 *   con grupos de 3), se trata como separador de miles ("1.250" → 1250).
 * - Cualquier otra forma ("abc", "1,2,3", "1..5") es inválida.
 */
export function parsearImporte(texto: string): number {
  const t = texto.trim().replace(/\s|€/g, '');
  if (t === '') return Number.NaN;
  if (t.includes(',')) {
    if (!/^\d{1,3}(\.\d{3})*,\d+$|^\d+,\d+$/.test(t)) return Number.NaN;
    return Number(t.replace(/\./g, '').replace(',', '.'));
  }
  if (/^\d+$/.test(t)) return Number(t);
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t);
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  return Number.NaN;
}
