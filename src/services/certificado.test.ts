import { describe, expect, it, vi } from 'vitest';
import type { ContextoCertificado } from '../types';

// certificado.ts importa db.ts (sql.js); aquí solo se prueba la función pura, así que no se carga.
vi.mock('./db', () => ({}));

import { comprobarRequisitosArt24 } from './certificado';

const HOY = new Date(2026, 5, 15);

function contextoValido(): ContextoCertificado {
  return {
    entidad: {
      id: 1,
      denominacion: 'Asociación Ficticia Luna de Papel',
      nif: 'G12345674',
      domicilio: 'Calle Imaginaria 1, 00000 Villaficción',
      acogidaLey49: true,
    },
    donante: {
      id: 1,
      tipo: 'FISICA',
      nombre: 'Ana Ejemplo Inventada',
      nif: '12345678Z',
      domicilio: 'Calle Ficticia 2, 00001 Ciudad Inventada',
      consentimientoFecha: '2024-01-10',
      versionPrivacidad: 'v1.0',
    },
    donacion: {
      id: 1,
      donanteId: 1,
      entidadId: 1,
      fecha: '2026-03-10',
      importeCentimos: 10000,
      formaPago: 'transferencia',
      destino: 'Programa de ayuda alimentaria',
    },
    hoy: HOY,
  };
}

describe('comprobarRequisitosArt24', () => {
  it('cumple con un contexto completo y válido', () => {
    const r = comprobarRequisitosArt24(contextoValido());
    expect(r.cumple).toBe(true);
    expect(r.incumplidos).toEqual([]);
  });

  it('no cumple si la entidad no está acogida a la Ley 49/2002', () => {
    const ctx = contextoValido();
    ctx.entidad.acogidaLey49 = false;
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('Ley 49/2002');
  });

  it('informa de la falta de domicilio del donante', () => {
    const ctx = contextoValido();
    ctx.donante.domicilio = '   ';
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('domicilio del donante');
  });

  it('informa de un NIF del donante inválido', () => {
    const ctx = contextoValido();
    ctx.donante.nif = '12345678A';
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('NIF');
  });

  it('informa de un destino vacío', () => {
    const ctx = contextoValido();
    ctx.donacion.destino = '';
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('destino');
  });

  it('informa de un importe 0', () => {
    const ctx = contextoValido();
    ctx.donacion.importeCentimos = 0;
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('importe');
  });

  it('informa de una fecha futura', () => {
    const ctx = contextoValido();
    ctx.donacion.fecha = '2026-12-31';
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(1);
    expect(r.incumplidos[0]).toContain('fecha');
  });

  it('acumula un mensaje por cada fallo cuando hay varios', () => {
    const ctx = contextoValido();
    ctx.donante.domicilio = '';
    ctx.donacion.destino = '';
    ctx.donacion.importeCentimos = 0;
    const r = comprobarRequisitosArt24(ctx);
    expect(r.cumple).toBe(false);
    expect(r.incumplidos).toHaveLength(3);
  });
});
