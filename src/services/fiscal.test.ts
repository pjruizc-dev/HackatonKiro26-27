import { describe, expect, it } from 'vitest';
import type { Donacion } from '../types/donacion';
import {
  calcularDeduccion,
  calcularFiscalDonante,
  esRecurrente,
  importesAnualesDonante,
} from './fiscal';
import { obtenerParametros } from './parametros-fiscales';

const p2026 = (() => {
  const r = obtenerParametros(2026);
  if (!r.ok) throw new Error(r.error);
  return r.valor;
})();

function donacion(id: number, donanteId: number, fecha: string, importeCentimos: number): Donacion {
  return { id, donanteId, entidadId: 1, fecha, importeCentimos, formaPago: 'transferencia', destino: 'Test' };
}

describe('esRecurrente', () => {
  it('es true con 3 ejercicios consecutivos crecientes', () => {
    expect(esRecurrente({ 2024: 100, 2025: 150, 2026: 200 }, 2026)).toBe(true);
  });

  it('es true con 3 ejercicios consecutivos iguales', () => {
    expect(esRecurrente({ 2024: 100, 2025: 100, 2026: 100 }, 2026)).toBe(true);
  });

  it('es false si falta el ejercicio e-1', () => {
    expect(esRecurrente({ 2024: 100, 2026: 200 }, 2026)).toBe(false);
  });

  it('es false si el importe decrece', () => {
    expect(esRecurrente({ 2024: 300, 2025: 200, 2026: 100 }, 2026)).toBe(false);
  });

  it('es false con solo 2 ejercicios', () => {
    expect(esRecurrente({ 2025: 100, 2026: 200 }, 2026)).toBe(false);
  });

  it('datos sintéticos: donante 1 (100, 150, 200) es recurrente en 2026', () => {
    expect(esRecurrente({ 2024: 100, 2025: 150, 2026: 200 }, 2026)).toBe(true);
  });

  it('datos sintéticos: donante 2 (300, 200, 100) no es recurrente', () => {
    expect(esRecurrente({ 2024: 300, 2025: 200, 2026: 100 }, 2026)).toBe(false);
  });
});

describe('calcularDeduccion', () => {
  it('IRPF 1000 € sin recurrencia = 500 €', () => {
    expect(calcularDeduccion('FISICA', 1000, false, p2026).deduccion).toBe(500);
  });

  it('IRPF 1000 € con recurrencia = 537,50 €', () => {
    expect(calcularDeduccion('FISICA', 1000, true, p2026).deduccion).toBe(537.5);
  });

  it('IRPF 200 € = 160 €', () => {
    expect(calcularDeduccion('FISICA', 200, false, p2026).deduccion).toBe(160);
  });

  it('IRPF 250 € = 200 €', () => {
    expect(calcularDeduccion('FISICA', 250, false, p2026).deduccion).toBe(200);
  });

  it('IS 1000 € = 400 € y con recurrencia = 500 €', () => {
    expect(calcularDeduccion('JURIDICA', 1000, false, p2026).deduccion).toBe(400);
    expect(calcularDeduccion('JURIDICA', 1000, true, p2026).deduccion).toBe(500);
  });

  it('importe 0 devuelve deducción 0 y sin desglose', () => {
    const r = calcularDeduccion('FISICA', 0, false, p2026);
    expect(r.deduccion).toBe(0);
    expect(r.desglose).toEqual([]);
  });

  it('la deducción nunca supera el importe', () => {
    for (const importe of [0.01, 1, 50, 250, 999.99, 100000]) {
      for (const tipo of ['FISICA', 'JURIDICA'] as const) {
        for (const rec of [false, true]) {
          expect(calcularDeduccion(tipo, importe, rec, p2026).deduccion).toBeLessThanOrEqual(importe);
        }
      }
    }
  });
});

describe('importesAnualesDonante', () => {
  it('suma por año en euros solo las donaciones del donante', () => {
    const donaciones = [
      donacion(1, 1, '2025-01-10', 10050),
      donacion(2, 1, '2025-06-10', 4950),
      donacion(3, 1, '2026-02-01', 20000),
      donacion(4, 2, '2025-03-01', 99900),
    ];
    expect(importesAnualesDonante(donaciones, 1)).toEqual({ 2025: 150, 2026: 200 });
  });

  it('devuelve un objeto vacío si el donante no tiene donaciones', () => {
    expect(importesAnualesDonante([donacion(1, 1, '2025-01-10', 100)], 9)).toEqual({});
  });
});

describe('calcularFiscalDonante', () => {
  it('devuelve ok false si el ejercicio no tiene parámetros', () => {
    expect(calcularFiscalDonante('FISICA', { 1999: 100 }, 1999).ok).toBe(false);
  });

  it('calcula recurrencia, deducción y porcentaje efectivo', () => {
    const r = calcularFiscalDonante('FISICA', { 2024: 100, 2025: 150, 2026: 200 }, 2026);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.valor.recurrente).toBe(true);
      expect(r.valor.importe).toBe(200);
      expect(r.valor.deduccion).toBe(160);
      expect(r.valor.porcentajeEfectivo).toBeCloseTo(0.8);
    }
  });
});
