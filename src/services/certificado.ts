import type { Certificado, ContextoCertificado, DatosCertificado, Resultado } from '../types';
import {
  listarCertificados,
  obtenerCertificadoDeDonacion,
  obtenerDonacion,
  obtenerDonante,
  obtenerEntidad,
  registrarCertificado,
  siguienteNumeroCertificado,
} from './db';
import { calcularCodigoIntegridad, verificarCodigo } from './hash';
import { validarFechaIso, validarNif } from './validadores';

// ───────────── Constantes de texto ─────────────

/** Mención fija del art. 16 de la Ley 49/2002 (la añade el generador del PDF). */
export const TEXTO_ART16 =
  'La entidad donataria se encuentra incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.';

/** Mención de irrevocabilidad de la donación (la añade el generador del PDF). */
export const TEXTO_IRREVOCABLE =
  'La donación tiene carácter irrevocable, salvo en los supuestos previstos en el artículo 647 del Código Civil.';

// ───────────── Requisitos del art. 24 ─────────────

export interface ResultadoRequisitos {
  cumple: boolean;
  incumplidos: string[];
}

const vacio = (s: unknown): boolean => typeof s !== 'string' || s.trim() === '';

/** Comprueba los requisitos del art. 24 Ley 49/2002. Función pura. */
export function comprobarRequisitosArt24(ctx: ContextoCertificado): ResultadoRequisitos {
  const { entidad, donante, donacion } = ctx;
  const hoy = ctx.hoy ?? new Date();
  const incumplidos: string[] = [];

  // Donante
  if (vacio(donante.nombre)) incumplidos.push('Falta el nombre del donante.');
  if (!validarNif(donante.nif).ok) incumplidos.push('El NIF/CIF del donante no es válido.');
  if (vacio(donante.domicilio)) incumplidos.push('Falta el domicilio del donante.');

  // Entidad
  if (vacio(entidad.denominacion)) incumplidos.push('Falta la denominación de la entidad.');
  if (!validarNif(entidad.nif).ok) incumplidos.push('El NIF de la entidad no es válido.');
  if (vacio(entidad.domicilio)) incumplidos.push('Falta el domicilio de la entidad.');
  if (entidad.acogidaLey49 !== true) {
    incumplidos.push(
      'La entidad no está acogida al régimen de la Ley 49/2002, por lo que no se pueden emitir certificados de donación.',
    );
  }

  // Donación
  if (!validarFechaIso(donacion.fecha, hoy).ok) {
    incumplidos.push('La fecha de la donación no es una fecha válida o es posterior a hoy.');
  }
  if (!Number.isFinite(donacion.importeCentimos) || donacion.importeCentimos <= 0) {
    incumplidos.push('El importe de la donación debe ser mayor que 0.');
  }
  if (vacio(donacion.destino)) incumplidos.push('Falta el destino de la donación.');

  return { cumple: incumplidos.length === 0, incumplidos };
}

// ───────────── Emisión y verificación ─────────────

/** Resultado de emitir: compatible con Resultado<Certificado>, añade la lista de incumplidos. */
export type ResultadoEmision =
  | { ok: true; valor: Certificado }
  | { ok: false; error: string; incumplidos?: string[] };

function hoyIso(): string {
  const h = new Date();
  return `${String(h.getFullYear()).padStart(4, '0')}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
}

/**
 * Construye los datos certificados solo con valores guardados en BD (ya recortados al guardar),
 * de modo que emisión y reconstrucción producen exactamente el mismo objeto.
 */
function construirDatos(
  numero: number,
  fechaEmision: string,
  donante: { nombre: string; nif: string; domicilio: string },
  entidad: { denominacion: string; nif: string; domicilio: string },
  donacion: { fecha: string; importeCentimos: number; formaPago: string; destino: string },
): DatosCertificado {
  return {
    numero,
    fechaEmision,
    donante: { nombre: donante.nombre, nif: donante.nif, domicilio: donante.domicilio },
    entidad: { denominacion: entidad.denominacion, nif: entidad.nif, domicilio: entidad.domicilio },
    donacion: {
      fecha: donacion.fecha,
      importeCentimos: donacion.importeCentimos,
      formaPago: donacion.formaPago,
      destino: donacion.destino,
    },
  };
}

/** Valida la donación, calcula el Código_Integridad y registra el certificado. */
export async function emitirCertificado(donacionId: number): Promise<ResultadoEmision> {
  const donacion = obtenerDonacion(donacionId);
  if (!donacion) return { ok: false, error: 'La donación indicada no existe.' };
  const donante = obtenerDonante(donacion.donanteId);
  if (!donante) return { ok: false, error: 'El donante de la donación no existe.' };
  const entidad = obtenerEntidad();

  if (!entidad.acogidaLey49) {
    return {
      ok: false,
      error:
        'La entidad no está acogida al régimen de la Ley 49/2002, por lo que no se pueden emitir certificados de donación.',
    };
  }
  if (obtenerCertificadoDeDonacion(donacionId)) {
    return { ok: false, error: 'Esta donación ya tiene un certificado emitido.' };
  }

  const req = comprobarRequisitosArt24({ entidad, donante, donacion });
  if (!req.cumple) {
    return {
      ok: false,
      error: `No se puede emitir el certificado: ${req.incumplidos.join(' ')}`,
      incumplidos: req.incumplidos,
    };
  }

  const datos = construirDatos(siguienteNumeroCertificado(), hoyIso(), donante, entidad, donacion);
  let codigo: string;
  try {
    codigo = await calcularCodigoIntegridad(datos);
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'No se pudo calcular el código de integridad.',
    };
  }

  return registrarCertificado({
    numero: datos.numero,
    donacionId,
    fechaEmision: datos.fechaEmision,
    codigoIntegridad: codigo,
  });
}

/** Reconstruye los DatosCertificado desde la BD (para regenerar el PDF o verificar el código). */
export function reconstruirDatosCertificado(certificado: Certificado): Resultado<DatosCertificado> {
  const donacion = obtenerDonacion(certificado.donacionId);
  if (!donacion) return { ok: false, error: 'La donación del certificado ya no existe.' };
  const donante = obtenerDonante(donacion.donanteId);
  if (!donante) return { ok: false, error: 'El donante del certificado ya no existe.' };
  return {
    ok: true,
    valor: construirDatos(
      certificado.numero,
      certificado.fechaEmision,
      donante,
      obtenerEntidad(),
      donacion,
    ),
  };
}

/** Comprueba si el código coincide con el recalculado desde los datos guardados del certificado. */
export async function verificarCertificado(
  numero: number,
  codigo: string,
): Promise<Resultado<boolean>> {
  const certificado = listarCertificados().find((c) => c.numero === numero);
  if (!certificado) return { ok: false, error: 'No existe ningún certificado con ese número.' };
  const datos = reconstruirDatosCertificado(certificado);
  if (!datos.ok) return datos;
  try {
    return { ok: true, valor: await verificarCodigo(datos.valor, codigo.trim().toLowerCase()) };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'No se pudo calcular el código de integridad.',
    };
  }
}
