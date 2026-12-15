/** Parámetros fiscales de un ejercicio. Los porcentajes son fracciones (0.80 = 80 %). */
export interface ParametrosEjercicio {
  irpf: {
    /** Importe en euros del primer tramo. */
    tramoBase: number;
    pctTramoBase: number;
    pctResto: number;
    /** Porcentaje que se aplica al resto con recurrencia. */
    pctRecurrente: number;
  };
  is: {
    pct: number;
    pctRecurrente: number;
  };
}

/** Un tramo del desglose de la deducción. Importes en euros. */
export interface Tramo {
  descripcion: string;
  /** Parte del importe donado que cae en este tramo. */
  importe: number;
  /** Porcentaje aplicado, como fracción. */
  porcentaje: number;
  /** Deducción del tramo. */
  deduccion: number;
}
