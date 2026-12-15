import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import initSqlJs from 'sql.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Se sirve el WASM real de sql.js desde disco (en Vitest `?url` no apunta a un fichero legible).
const { RUTA_WASM } = vi.hoisted(() => ({
  RUTA_WASM: `${process.cwd().replace(/\\/g, '/')}/node_modules/sql.js/dist/sql-wasm.wasm`,
}));
vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({ default: RUTA_WASM }));

import { generarPdf } from './certificado-pdf';
import { emitirCertificado, reconstruirDatosCertificado, verificarCertificado } from './certificado';
import {
  CLAVE_LOCALSTORAGE,
  VERSION_PRIVACIDAD,
  borrarDonante,
  crearDonante,
  exportarDonanteJson,
  exportarJson,
  exportarSqlite,
  guardarEntidad,
  iniciarBD,
  listarCertificados,
  listarDonaciones,
  listarDonantes,
  obtenerDonante,
  obtenerEntidad,
} from './db';

const RUTA_SEMILLA = resolve(process.cwd(), 'data', 'donaciones.sqlite');

const NUEVO = {
  tipo: 'FISICA' as const,
  nombre: 'Nuevo Donante Ficticio',
  nif: '45678901G',
  domicilio: 'Calle Nueva 9, 00009 Ciudad Inventada',
};

function leerBlob(blob: Blob): Promise<Uint8Array> {
  return new Promise((ok, ko) => {
    const lector = new FileReader();
    lector.onload = () => ok(new Uint8Array(lector.result as ArrayBuffer));
    lector.onerror = () => ko(lector.error);
    lector.readAsArrayBuffer(blob);
  });
}

async function contarFilas(bytes: Uint8Array): Promise<Record<string, number>> {
  const SQL = await initSqlJs({ locateFile: () => RUTA_WASM });
  const bd = new SQL.Database(bytes);
  try {
    const conteo: Record<string, number> = {};
    for (const t of ['entidad', 'donantes', 'donaciones', 'certificados']) {
      const s = bd.prepare(`SELECT COUNT(*) AS n FROM ${t}`);
      s.step();
      conteo[t] = Number(s.getAsObject().n);
      s.free();
    }
    return conteo;
  } finally {
    bd.close();
  }
}

describe('Integración de la base de datos SQLite real', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).endsWith('data/donaciones.sqlite')) {
          const buf = readFileSync(RUTA_SEMILLA);
          return new Response(new Uint8Array(buf), { status: 200 });
        }
        return new Response('no encontrado', { status: 404 });
      }),
    );
    await iniciarBD();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  describe('carga y persistencia', () => {
    it('carga donaciones.sqlite en sql.js con los datos sintéticos y los guarda en localStorage', () => {
      expect(listarDonantes()).toHaveLength(6);
      expect(listarDonaciones()).toHaveLength(14);
      expect(listarCertificados()).toHaveLength(0);
      expect(obtenerEntidad().acogidaLey49).toBe(true);
      expect(localStorage.getItem(CLAVE_LOCALSTORAGE)).toBeTruthy();
    });

    it('recupera tras una nueva iniciarBD el cambio escrito antes', async () => {
      const r = crearDonante(NUEVO, true);
      expect(r.ok).toBe(true);
      await iniciarBD();
      expect(listarDonantes()).toHaveLength(7);
      expect(listarDonantes().some((d) => d.nif === NUEVO.nif)).toBe(true);
    });
  });

  describe('alta de donantes', () => {
    it('rechaza el alta sin consentimiento y no crea el registro', () => {
      const r = crearDonante(NUEVO, false);
      expect(r.ok).toBe(false);
      expect(listarDonantes()).toHaveLength(6);
    });

    it('rechaza un NIF duplicado, también con minúsculas y espacios', () => {
      expect(crearDonante({ ...NUEVO, nif: '12345678Z' }, true).ok).toBe(false);
      expect(crearDonante({ ...NUEVO, nif: '12345678z' }, true).ok).toBe(false);
      expect(crearDonante({ ...NUEVO, nif: ' 12345678 z ' }, true).ok).toBe(false);
      expect(listarDonantes()).toHaveLength(6);
    });

    it('guarda en el alta válida la fecha de consentimiento ISO y la versión de privacidad v1.0', () => {
      const r = crearDonante(NUEVO, true);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.valor.consentimientoFecha).toMatch(/^\d{4}-\d{2}-\d{2}/);
      expect(Number.isNaN(Date.parse(r.valor.consentimientoFecha))).toBe(false);
      expect(r.valor.versionPrivacidad).toBe('v1.0');
      expect(VERSION_PRIVACIDAD).toBe('v1.0');
    });

    it('guarda y recupera literalmente nombres maliciosos sin alterar las tablas', async () => {
      const nombres = ["Robert'); DROP TABLE donantes;--", '<script>alert(1)</script>'];
      const nifs = ['45678901G', '56789012B'];
      const ids: number[] = [];
      nombres.forEach((nombre, i) => {
        const r = crearDonante({ ...NUEVO, nombre, nif: nifs[i] }, true);
        expect(r.ok).toBe(true);
        if (r.ok) ids.push(r.valor.id);
      });
      await iniciarBD();
      nombres.forEach((nombre, i) => expect(obtenerDonante(ids[i])?.nombre).toBe(nombre));
      expect(listarDonantes()).toHaveLength(8);
      expect(listarDonaciones()).toHaveLength(14);
    });
  });

  describe('exportación y borrado de un donante', () => {
    it('exporta en JSON el donante con sus donaciones', () => {
      const exp = exportarDonanteJson(1);
      expect(exp.donante.nif).toBe('12345678Z');
      expect(exp.donaciones).toHaveLength(listarDonaciones({ donanteId: 1 }).length);
      expect(exp.donaciones.length).toBeGreaterThan(0);
      expect(exp.donaciones.every((d) => d.donanteId === 1)).toBe(true);
      expect(exp.certificados).toHaveLength(0);
    });

    it('borra en cascada donaciones y certificados del donante sin tocar los de otros', async () => {
      const donacionesD2 = listarDonaciones({ donanteId: 2 }).length;
      const total = listarDonaciones().length;
      const eliminadas = listarDonaciones({ donanteId: 1 }).length;
      expect((await emitirCertificado(1)).ok).toBe(true); // donante 1
      expect((await emitirCertificado(2)).ok).toBe(true); // donante 2
      expect(listarCertificados()).toHaveLength(2);

      borrarDonante(1);

      expect(obtenerDonante(1)).toBeNull();
      expect(listarDonaciones({ donanteId: 1 })).toHaveLength(0);
      const restantes = listarCertificados();
      expect(restantes).toHaveLength(1);
      expect(restantes[0].donacionId).toBe(2);
      expect(listarDonaciones({ donanteId: 2 })).toHaveLength(donacionesD2);
      expect(listarDonaciones()).toHaveLength(total - eliminadas);
    });
  });

  describe('certificados', () => {
    it('bloquea la emisión con acogidaLey49=false sin crear registro', async () => {
      const g = guardarEntidad({ ...obtenerEntidad(), acogidaLey49: false });
      expect(g.ok).toBe(true);
      const r = await emitirCertificado(1);
      expect(r.ok).toBe(false);
      expect(listarCertificados()).toHaveLength(0);
    });

    it('emite un certificado válido con código SHA-256 de 64 hexadecimales', async () => {
      const r = await emitirCertificado(1);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.valor.codigoIntegridad).toMatch(/^[0-9a-f]{64}$/);
      expect(r.valor.numero).toBe(1);
      expect(listarCertificados()).toHaveLength(1);
    });

    it('rechaza la doble emisión sobre la misma donación', async () => {
      expect((await emitirCertificado(1)).ok).toBe(true);
      const segunda = await emitirCertificado(1);
      expect(segunda.ok).toBe(false);
      expect(listarCertificados()).toHaveLength(1);
    });

    it('genera un PDF no vacío cuyo contenido incluye el código de integridad', async () => {
      const r = await emitirCertificado(1);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const datos = reconstruirDatosCertificado(r.valor);
      expect(datos.ok).toBe(true);
      if (!datos.ok) return;
      const pdf = generarPdf(r.valor, datos.valor);
      expect(pdf.size).toBeGreaterThan(0);
      expect(pdf.type).toBe('application/pdf');
      const bytes = await leerBlob(pdf);
      const texto = new TextDecoder('latin1').decode(bytes);
      expect(texto.startsWith('%PDF')).toBe(true);
      const c = r.valor.codigoIntegridad;
      expect(texto).toContain(c.slice(0, 32));
      expect(texto).toContain(c.slice(32));
    });

    it('verifica con true el código emitido y con false uno alterado', async () => {
      const r = await emitirCertificado(1);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const bueno = await verificarCertificado(r.valor.numero, r.valor.codigoIntegridad);
      expect(bueno).toEqual({ ok: true, valor: true });
      const c = r.valor.codigoIntegridad;
      const alterado = (c[0] === 'a' ? 'b' : 'a') + c.slice(1);
      const malo = await verificarCertificado(r.valor.numero, alterado);
      expect(malo).toEqual({ ok: true, valor: false });
    });
  });

  describe('exportación de la base', () => {
    it('exporta JSON válido con las tablas y conteos coherentes', async () => {
      await emitirCertificado(1);
      const j = JSON.parse(exportarJson());
      expect(Object.keys(j).sort()).toEqual(['certificados', 'donaciones', 'donantes', 'entidad']);
      expect(j.donantes).toHaveLength(6);
      expect(j.donaciones).toHaveLength(14);
      expect(j.certificados).toHaveLength(1);
      expect(j.entidad.nif).toBe('G12345674');
    });

    it('exporta SQLite cuyos bytes se cargan de nuevo en sql.js con los mismos conteos', async () => {
      await emitirCertificado(1);
      const conteo = await contarFilas(exportarSqlite());
      expect(conteo).toEqual({ entidad: 1, donantes: 6, donaciones: 14, certificados: 1 });
    });
  });
});
