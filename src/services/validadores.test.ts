import { describe, it, expect } from 'vitest';
import {
  normalizarNif,
  validarNif,
  validarFechaIso,
  validarImporte,
  validarTextoObligatorio,
} from './validadores';

describe('normalizarNif', () => {
  it('elimina espacios y guiones', () => {
    expect(normalizarNif(' 1234 5678-Z ')).toBe('12345678Z');
  });
  it('pasa a mayúsculas', () => {
    expect(normalizarNif('x1234567l')).toBe('X1234567L');
  });
});

describe('validarNif', () => {
  it.each(['12345678Z', '23456789D', 'X1234567L', 'B76543214', 'A23456783', 'G12345674'])(
    'acepta el identificador válido %s',
    (nif) => {
      expect(validarNif(nif)).toEqual({ ok: true, valor: nif });
    },
  );

  it('acepta y normaliza minúsculas, espacios y guiones', () => {
    expect(validarNif(' 12345678-z ')).toEqual({ ok: true, valor: '12345678Z' });
  });

  it('rechaza un DNI con letra de control errónea', () => {
    expect(validarNif('12345678A').ok).toBe(false);
  });

  it('rechaza un CIF con carácter de control erróneo', () => {
    expect(validarNif('B76543215').ok).toBe(false);
  });

  it('rechaza formatos incorrectos', () => {
    expect(validarNif('ABC').ok).toBe(false);
    expect(validarNif('1234567Z').ok).toBe(false);
  });

  it('rechaza la cadena vacía', () => {
    const r = validarNif('');
    expect(r.ok).toBe(false);
  });
});

describe('validarFechaIso', () => {
  const hoy = new Date(2024, 5, 15);

  it('acepta una fecha válida', () => {
    expect(validarFechaIso('2024-03-10', hoy)).toEqual({ ok: true, valor: '2024-03-10' });
  });
  it('acepta la fecha de hoy', () => {
    expect(validarFechaIso('2024-06-15', hoy).ok).toBe(true);
  });
  it('rechaza el 31 de abril', () => {
    expect(validarFechaIso('2024-04-31', hoy).ok).toBe(false);
  });
  it('rechaza 29 de febrero en año no bisiesto', () => {
    expect(validarFechaIso('2023-02-29', hoy).ok).toBe(false);
  });
  it('acepta 29 de febrero en año bisiesto', () => {
    expect(validarFechaIso('2024-02-29', hoy).ok).toBe(true);
  });
  it('rechaza formato incorrecto', () => {
    expect(validarFechaIso('15/06/2024', hoy).ok).toBe(false);
    expect(validarFechaIso('2024-6-5', hoy).ok).toBe(false);
  });
  it('rechaza fechas futuras', () => {
    expect(validarFechaIso('2024-06-16', hoy).ok).toBe(false);
  });
});

describe('validarImporte', () => {
  it('rechaza 0', () => {
    expect(validarImporte(0).ok).toBe(false);
  });
  it('rechaza negativos', () => {
    expect(validarImporte(-5).ok).toBe(false);
  });
  it('rechaza NaN e Infinity', () => {
    expect(validarImporte(NaN).ok).toBe(false);
    expect(validarImporte(Infinity).ok).toBe(false);
  });
  it('rechaza cadenas', () => {
    expect(validarImporte('10').ok).toBe(false);
  });
  it('rechaza 3 decimales', () => {
    expect(validarImporte(1.234).ok).toBe(false);
  });
  it('acepta 0.07 y 12.5', () => {
    expect(validarImporte(0.07)).toEqual({ ok: true, valor: 0.07 });
    expect(validarImporte(12.5)).toEqual({ ok: true, valor: 12.5 });
  });
});

describe('validarTextoObligatorio', () => {
  it('rechaza texto vacío', () => {
    expect(validarTextoObligatorio('', 'nombre').ok).toBe(false);
  });
  it('rechaza solo espacios y menciona el campo', () => {
    const r = validarTextoObligatorio('   ', 'nombre');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('nombre');
  });
  it('acepta texto válido', () => {
    expect(validarTextoObligatorio('Ana', 'nombre')).toEqual({ ok: true, valor: 'Ana' });
  });
});
