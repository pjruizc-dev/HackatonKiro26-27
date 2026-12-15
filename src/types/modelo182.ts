/** Registro de un donante en el borrador del Modelo 182. Orientativo. */
export interface Registro182 {
  nif: string;
  /** Nombre o razón social. */
  nombre: string;
  /** Importe anual acumulado del ejercicio, en euros. */
  importe: number;
  /** Porcentaje de deducción aplicado, como fracción. */
  porcentajeDeduccion: number;
  recurrente: boolean;
}
