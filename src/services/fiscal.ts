import type { Resultado } from "../types/comun";
import type { Donacion } from "../types/donacion";
import type { TipoDonante } from "../types/donante";
import type { ParametrosEjercicio, Tramo } from "../types/fiscal";
import { obtenerParametros } from "./parametros-fiscales";

const redondear = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

const pctTexto = (p: number): string => `${redondear(p * 100).toString().replace(".", ",")} %`;

/**
 * Recurrencia (Ley 49/2002 tras el RDL 6/2023): importe > 0 en los ejercicios
 * e-2, e-1 y e, con importes no decrecientes.
 */
export function esRecurrente(importesPorEjercicio: Record<number, number>, ejercicio: number): boolean {
  const imp = (y: number): number => {
    const v = importesPorEjercicio[y];
    return typeof v === "number" && Number.isFinite(v) ? v : 0;
  };
  const a = imp(ejercicio - 2);
  const b = imp(ejercicio - 1);
  const c = imp(ejercicio);
  return a > 0 && b > 0 && c > 0 && b >= a && c >= b;
}

/** Calcula la deducción y su desglose por tramos. Importes en euros. */
export function calcularDeduccion(
  tipo: TipoDonante,
  importe: number,
  recurrente: boolean,
  p: ParametrosEjercicio,
): { desglose: Tramo[]; deduccion: number } {
  if (typeof importe !== "number" || !Number.isFinite(importe) || importe <= 0) {
    return { desglose: [], deduccion: 0 };
  }
  const desglose: Tramo[] = [];
  const tramo = (descripcion: string, parte: number, porcentaje: number): void => {
    desglose.push({
      descripcion,
      importe: redondear(parte),
      porcentaje,
      deduccion: redondear(parte * porcentaje),
    });
  };

  if (tipo === "FISICA") {
    const base = Math.min(importe, p.irpf.tramoBase);
    const resto = importe - base;
    tramo(`Primeros ${p.irpf.tramoBase} € (${pctTexto(p.irpf.pctTramoBase)})`, base, p.irpf.pctTramoBase);
    if (resto > 0) {
      const pct = recurrente ? p.irpf.pctRecurrente : p.irpf.pctResto;
      tramo(
        `Resto del importe (${pctTexto(pct)}${recurrente ? ", donación recurrente" : ""})`,
        resto,
        pct,
      );
    }
  } else {
    const pct = recurrente ? p.is.pctRecurrente : p.is.pct;
    tramo(
      `Importe total (${pctTexto(pct)}${recurrente ? ", donación recurrente" : ""})`,
      importe,
      pct,
    );
  }

  const total = redondear(desglose.reduce((s, t) => s + t.deduccion, 0));
  const deduccion = Math.min(Math.max(total, 0), redondear(importe));
  return { desglose, deduccion };
}

/** Suma por año (en euros) de las donaciones de un donante. */
export function importesAnualesDonante(donaciones: Donacion[], donanteId: number): Record<number, number> {
  const centimos: Record<number, number> = {};
  for (const d of donaciones) {
    if (d.donanteId !== donanteId) continue;
    const anio = Number.parseInt(d.fecha.slice(0, 4), 10);
    if (!Number.isFinite(anio)) continue;
    centimos[anio] = (centimos[anio] ?? 0) + d.importeCentimos;
  }
  const euros: Record<number, number> = {};
  for (const k of Object.keys(centimos)) euros[Number(k)] = centimos[Number(k)] / 100;
  return euros;
}

export interface FiscalDonante {
  recurrente: boolean;
  desglose: Tramo[];
  deduccion: number;
  /** Deducción / importe, como fracción (0 si no hay importe). */
  porcentajeEfectivo: number;
  importe: number;
}

/** Cálculo fiscal completo de un donante en un ejercicio, detectando la recurrencia. */
export function calcularFiscalDonante(
  tipo: TipoDonante,
  importesPorEjercicio: Record<number, number>,
  ejercicio: number,
): Resultado<FiscalDonante> {
  const params = obtenerParametros(ejercicio);
  if (!params.ok) return params;
  const raw = importesPorEjercicio[ejercicio];
  const importe = typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? redondear(raw) : 0;
  const recurrente = esRecurrente(importesPorEjercicio, ejercicio);
  const { desglose, deduccion } = calcularDeduccion(tipo, importe, recurrente, params.valor);
  return {
    ok: true,
    valor: {
      recurrente,
      desglose,
      deduccion,
      porcentajeEfectivo: importe > 0 ? deduccion / importe : 0,
      importe,
    },
  };
}
