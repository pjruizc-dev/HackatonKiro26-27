import type { TipoDonante } from './donante';

/** Registro de un donante en el borrador del Modelo 182. Orientativo. */
export interface Registro182 {
  nif: string;
  /** Nombre o razón social. */
  nombre: string;
  /** Tipo de persona del donante. */
  tipoDonante: TipoDonante;
  /** Clave de donativo (A = donativos en general, Ley 49/2002). */
  claveDonativo: string;
  /** Naturaleza del donante/donativo, en texto. */
  naturaleza: string;
  /** Importe anual acumulado del ejercicio, en euros. */
  importe: number;
  /** Porcentaje de deducción aplicado, como fracción (efectivo). */
  porcentajeDeduccion: number;
  /** Deducción resultante, en euros. */
  deduccion: number;
  recurrente: boolean;
}
