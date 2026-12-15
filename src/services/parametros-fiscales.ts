import type { Resultado } from "../types/comun";
import type { ParametrosEjercicio } from "../types/fiscal";

/**
 * Parámetros fiscales por ejercicio (Ley 49/2002 tras el RDL 6/2023).
 *
 * Son datos separados de la lógica de cálculo: para actualizar un ejercicio
 * o añadir uno nuevo basta con editar esta tabla. Son valores orientativos,
 * no constituyen asesoramiento fiscal.
 *
 * IRPF: 80 % de los primeros 250 € y 40 % del resto; con recurrencia el
 * resto pasa al 45 % (el 80 % del primer tramo se mantiene).
 * IS: 40 % general y 50 % con recurrencia.
 */
const PARAMETROS_FISCALES: Record<number, ParametrosEjercicio> = {
  2024: {
    irpf: { tramoBase: 250, pctTramoBase: 0.8, pctResto: 0.4, pctRecurrente: 0.45 },
    is: { pct: 0.4, pctRecurrente: 0.5 },
  },
  2025: {
    irpf: { tramoBase: 250, pctTramoBase: 0.8, pctResto: 0.4, pctRecurrente: 0.45 },
    is: { pct: 0.4, pctRecurrente: 0.5 },
  },
  2026: {
    irpf: { tramoBase: 250, pctTramoBase: 0.8, pctResto: 0.4, pctRecurrente: 0.45 },
    is: { pct: 0.4, pctRecurrente: 0.5 },
  },
};

/** Ejercicios con parámetros definidos, en orden ascendente. */
export const EJERCICIOS_DISPONIBLES: number[] = Object.keys(PARAMETROS_FISCALES)
  .map(Number)
  .sort((a, b) => a - b);

/** Devuelve los parámetros del ejercicio o un error en español si no existe. */
export function obtenerParametros(ejercicio: number): Resultado<ParametrosEjercicio> {
  const parametros = Object.prototype.hasOwnProperty.call(PARAMETROS_FISCALES, ejercicio)
    ? PARAMETROS_FISCALES[ejercicio]
    : undefined;
  if (!parametros) {
    return {
      ok: false,
      error: `No hay parámetros fiscales para el ejercicio ${ejercicio}. Ejercicios disponibles: ${EJERCICIOS_DISPONIBLES.join(", ")}.`,
    };
  }
  return { ok: true, valor: parametros };
}
