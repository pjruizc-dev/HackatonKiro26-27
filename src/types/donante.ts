import type { Certificado } from './certificado';
import type { Donacion } from './donacion';

/** Tipo de persona del donante. */
export type TipoDonante = 'FISICA' | 'JURIDICA';

/** Persona física o jurídica que realiza donaciones. */
export interface Donante {
  id: number;
  tipo: TipoDonante;
  nombre: string;
  /** NIF/NIE/CIF normalizado (mayúsculas, sin espacios ni guiones). Único. */
  nif: string;
  domicilio: string;
  /** Fecha ISO (AAAA-MM-DD) en la que se registró el consentimiento RGPD. */
  consentimientoFecha: string;
  /** Versión del texto de privacidad aceptado (valor inicial 'v1.0'). */
  versionPrivacidad: string;
}

/** Datos para dar de alta un donante. El consentimiento se pasa aparte a `crearDonante`. */
export type NuevoDonante = Pick<Donante, 'tipo' | 'nombre' | 'nif' | 'domicilio'>;

/** Datos de un donante exportados en JSON (derecho de acceso y portabilidad). */
export interface DonanteExportado {
  donante: Donante;
  /** Solo las donaciones de este donante. */
  donaciones: Donacion[];
  /** Solo los certificados de las donaciones de este donante. */
  certificados: Certificado[];
}
