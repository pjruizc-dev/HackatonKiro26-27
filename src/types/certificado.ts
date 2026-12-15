import type { Donacion } from './donacion';
import type { Donante } from './donante';
import type { Entidad } from './entidad';

/** Certificado de donación emitido según el art. 24 de la Ley 49/2002. */
export interface Certificado {
  id: number;
  /** Número correlativo único. */
  numero: number;
  /** Donación certificada. Solo puede haber un certificado por donación. */
  donacionId: number;
  /** Fecha ISO AAAA-MM-DD. */
  fechaEmision: string;
  /** SHA-256 en hexadecimal minúscula (64 caracteres). */
  codigoIntegridad: string;
}

/** Datos para registrar un certificado (sin identificador). */
export type NuevoCertificado = Omit<Certificado, 'id'>;

/** Contexto para comprobar los requisitos del art. 24 de la Ley 49/2002. */
export interface ContextoCertificado {
  entidad: Entidad;
  donante: Donante;
  donacion: Donacion;
  /** Fecha de referencia para "no futura". Por defecto, la actual. */
  hoy?: Date;
}

/**
 * Datos sobre los que se calcula el código de integridad y se genera el PDF.
 * No incluye el propio código.
 */
export interface DatosCertificado {
  numero: number;
  fechaEmision: string;
  donante: { nombre: string; nif: string; domicilio: string };
  entidad: { denominacion: string; nif: string; domicilio: string };
  donacion: {
    fecha: string;
    importeCentimos: number;
    formaPago: string;
    destino: string;
  };
}
