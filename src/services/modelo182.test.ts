import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Donacion } from '../types/donacion';
import type { Donante } from '../types/donante';
import type { Registro182 } from '../types/modelo182';
import { exportarModelo182Csv, exportarModelo182Json, generarModelo182 } from './modelo182';

interface DonanteJson {
  id: number;
  tipo: 'FISICA' | 'JURIDICA';
  nombre: string;
  nif: string;
  domicilio: string;
  consentimiento_fecha: string;
  version_privacidad: string;
}
interface DonacionJson {
  id: number;
  donante_id: number;
  fecha: string;
  importe: number;
  forma_pago: string;
  destino: string;
}

const datos = JSON.parse(readFileSync(resolve(process.cwd(), 'data', 'datos-sinteticos.json'), 'utf8')) as {
  donantes: DonanteJson[];
  donaciones: DonacionJson[];
};

const donantes: Donante[] = datos.donantes.map((d) => ({
  id: d.id,
  tipo: d.tipo,
  nombre: d.nombre,
  nif: d.nif,
  domicilio: d.domicilio,
  consentimientoFecha: d.consentimiento_fecha,
  versionPrivacidad: d.version_privacidad,
}));

const donaciones: Donacion[] = datos.donaciones.map((d) => ({
  id: d.id,
  donanteId: d.donante_id,
  entidadId: 1,
  fecha: d.fecha,
  importeCentimos: Math.round(d.importe * 100),
  formaPago: d.forma_pago,
  destino: d.destino,
}));

function generar(ej: number, dons: Donacion[] = donaciones) {
  const r = generarModelo182(dons, donantes, ej);
  if (!r.ok) throw new Error(r.error);
  return r.valor;
}

describe('generarModelo182', () => {
  it('total 2024 = 1480', () => {
    expect(generar(2024).total).toBe(1480);
  });

  it('total 2025 = 4400,50', () => {
    expect(generar(2025).total).toBe(4400.5);
  });

  it('total 2026 = 4920,75', () => {
    expect(generar(2026).total).toBe(4920.75);
  });

  it('el total es la suma de los importes de los registros', () => {
    for (const ej of [2024, 2025, 2026]) {
      const { registros, total } = generar(ej);
      const suma = registros.reduce((s, r) => s + Math.round(r.importe * 100), 0);
      expect(suma).toBe(Math.round(total * 100));
    }
  });

  it('una donación de otro ejercicio no afecta al total de 2024', () => {
    const extra: Donacion = {
      id: 9999,
      donanteId: 1,
      entidadId: 1,
      fecha: '2023-05-01',
      importeCentimos: 50000,
      formaPago: 'transferencia',
      destino: 'Test',
    };
    expect(generar(2024, [...donaciones, extra]).total).toBe(1480);
  });

  it('devuelve error si el ejercicio no tiene parámetros fiscales', () => {
    const r = generarModelo182(donaciones, donantes, 2023);
    expect(r.ok).toBe(false);
  });
});

describe('exportarModelo182Csv', () => {
  const base: Registro182 = {
    nif: '12345678Z',
    nombre: 'Ana',
    tipoDonante: 'FISICA',
    claveDonativo: 'A',
    naturaleza: 'Persona física',
    importe: 1234.5,
    porcentajeDeduccion: 0.5,
    deduccion: 617.25,
    recurrente: false,
  };

  it('incluye cabecera, separador ; y coma decimal', () => {
    const lineas = exportarModelo182Csv([base]).replace('\uFEFF', '').split('\r\n');
    expect(lineas[0].startsWith('NIF;Nombre o razón social;')).toBe(true);
    expect(lineas[1]).toBe('12345678Z;Ana;FISICA;A;Persona física;1234,50;50,00;617,25;No');
  });

  it('escapa las comillas duplicándolas y entrecomilla el campo', () => {
    const csv = exportarModelo182Csv([{ ...base, nombre: 'Ana "la" Ejemplo' }]);
    expect(csv).toContain('"Ana ""la"" Ejemplo"');
  });

  it('antepone una comilla simple a valores que empiezan por =, +, - o @', () => {
    for (const c of ['=', '+', '-', '@']) {
      const csv = exportarModelo182Csv([{ ...base, nombre: `${c}CMD` }]);
      expect(csv).toContain(`'${c}CMD`);
    }
  });
});

describe('exportarModelo182Json', () => {
  it('incluye el aviso, el ejercicio y el total', () => {
    const { registros, total } = generar(2024);
    const json = JSON.parse(exportarModelo182Json(2024, registros, total));
    expect(json.aviso).toContain('borrador orientativo');
    expect(json.ejercicio).toBe(2024);
    expect(json.total).toBe(1480);
    expect(json.registros).toHaveLength(registros.length);
  });
});
