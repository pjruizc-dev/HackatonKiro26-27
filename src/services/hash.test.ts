// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { calcularCodigoIntegridad, representacionCanonica, verificarCodigo } from './hash';
import type { DatosCertificado } from '../types';

const datos: DatosCertificado = {
  numero: 1,
  fechaEmision: '2024-06-15',
  donante: { nombre: 'Ana Pérez', nif: '12345678Z', domicilio: 'C/ Mayor 1' },
  entidad: { denominacion: 'Fundación Ejemplo', nif: 'G12345674', domicilio: 'C/ Real 2' },
  donacion: { fecha: '2024-06-01', importeCentimos: 5000, formaPago: 'transferencia', destino: 'general' },
};

describe('calcularCodigoIntegridad', () => {
  it('devuelve 64 caracteres hexadecimales en minúscula', async () => {
    expect(await calcularCodigoIntegridad(datos)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('coincide con el SHA-256 de node:crypto sobre la representación canónica', async () => {
    const esperado = createHash('sha256').update(representacionCanonica(datos), 'utf8').digest('hex');
    expect(await calcularCodigoIntegridad(datos)).toBe(esperado);
  });

  it('es determinista aunque cambie el orden de las claves', async () => {
    const reordenado = {
      donacion: { destino: 'general', formaPago: 'transferencia', importeCentimos: 5000, fecha: '2024-06-01' },
      entidad: { domicilio: 'C/ Real 2', nif: 'G12345674', denominacion: 'Fundación Ejemplo' },
      donante: { domicilio: 'C/ Mayor 1', nif: '12345678Z', nombre: 'Ana Pérez' },
      fechaEmision: '2024-06-15',
      numero: 1,
    } as DatosCertificado;
    expect(await calcularCodigoIntegridad(reordenado)).toBe(await calcularCodigoIntegridad(datos));
  });

  it('cambia al modificar un campo', async () => {
    const modificado = { ...datos, donacion: { ...datos.donacion, importeCentimos: 5001 } };
    expect(await calcularCodigoIntegridad(modificado)).not.toBe(await calcularCodigoIntegridad(datos));
  });
});

describe('verificarCodigo', () => {
  it('devuelve true con el código correcto', async () => {
    const codigo = await calcularCodigoIntegridad(datos);
    expect(await verificarCodigo(datos, codigo)).toBe(true);
  });

  it('devuelve false si el código está alterado', async () => {
    const codigo = await calcularCodigoIntegridad(datos);
    const alterado = (codigo[0] === '0' ? '1' : '0') + codigo.slice(1);
    expect(await verificarCodigo(datos, alterado)).toBe(false);
  });

  it('devuelve false si los datos cambian', async () => {
    const codigo = await calcularCodigoIntegridad(datos);
    expect(await verificarCodigo({ ...datos, numero: 2 }, codigo)).toBe(false);
  });

  it('rechaza el código en mayúsculas (comparación exacta)', async () => {
    const codigo = await calcularCodigoIntegridad(datos);
    expect(await verificarCodigo(datos, codigo.toUpperCase())).toBe(false);
  });
});
