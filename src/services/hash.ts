import type { DatosCertificado } from '../types';

const ERROR_SIN_CRYPTO =
  'Este navegador no permite calcular el código de integridad. Use un navegador actualizado y una conexión segura.';

/** Ordena las claves de objetos de forma recursiva. Los arrays conservan su orden. */
function ordenar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(ordenar);
  if (valor !== null && typeof valor === 'object') {
    const origen = valor as Record<string, unknown>;
    const resultado: Record<string, unknown> = {};
    for (const clave of Object.keys(origen).sort()) {
      resultado[clave] = ordenar(origen[clave]);
    }
    return resultado;
  }
  return valor;
}

/** JSON determinista con las claves ordenadas recursivamente. */
export function representacionCanonica(datos: DatosCertificado): string {
  return JSON.stringify(ordenar(datos));
}

/** SHA-256 de la representación canónica, en 64 caracteres hexadecimales minúsculos. */
export async function calcularCodigoIntegridad(datos: DatosCertificado): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(ERROR_SIN_CRYPTO);
  }
  const bytes = new TextEncoder().encode(representacionCanonica(datos));
  const digest = await subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Indica si el código coincide con el recalculado a partir de los datos. */
export async function verificarCodigo(datos: DatosCertificado, codigo: string): Promise<boolean> {
  const calculado = await calcularCodigoIntegridad(datos);
  return calculado === codigo;
}
