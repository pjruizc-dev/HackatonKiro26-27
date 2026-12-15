// Servidor MCP (stdio) de solo lectura sobre data/donaciones.sqlite.
// La base se lee en memoria y nunca se escribe de vuelta al disco.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const RUTA_DB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'donaciones.sqlite');

// SQL constante; los valores variables siempre van como parámetros `?`.
const SQL_TOTAL_GLOBAL =
  'SELECT COUNT(*) AS n, COALESCE(SUM(importe_centimos), 0) AS total FROM donaciones WHERE importe_centimos > ?';
const SQL_POR_EJERCICIO =
  'SELECT substr(fecha, 1, 4) AS ejercicio, COUNT(*) AS n, SUM(importe_centimos) AS total ' +
  'FROM donaciones WHERE importe_centimos > ? GROUP BY ejercicio ORDER BY ejercicio';
const SQL_DONANTES =
  "SELECT id, tipo, nombre, '*****' || substr(nif, -4) AS nif_enmascarado " +
  'FROM donantes ORDER BY id LIMIT ?';

function abrirBase(SQL) {
  if (!existsSync(RUTA_DB)) {
    throw new Error(
      `No se encuentra la base de datos en ${RUTA_DB}. Genérela primero con "npm run generar-db".`,
    );
  }
  return new SQL.Database(readFileSync(RUTA_DB));
}

function consultar(db, sql, params) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const filas = [];
    while (stmt.step()) filas.push(stmt.getAsObject());
    return filas;
  } finally {
    stmt.free();
  }
}

const euros = (centimos) => Number((Number(centimos) / 100).toFixed(2));
const texto = (obj) => ({ content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }] });
const fallo = (e) => ({ isError: true, content: [{ type: 'text', text: `Error: ${e.message}` }] });

const SQL = await initSqlJs();
const servidor = new McpServer({ name: 'kirodonaciones-sqlite', version: '1.0.0' });

servidor.registerTool(
  'resumen_donaciones',
  {
    description:
      'Resumen de solo lectura: número de donaciones, total por ejercicio y total global (importes en euros).',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  async () => {
    let db;
    try {
      db = abrirBase(SQL);
      const [global] = consultar(db, SQL_TOTAL_GLOBAL, [0]);
      const porEjercicio = consultar(db, SQL_POR_EJERCICIO, [0]).map((f) => ({
        ejercicio: f.ejercicio,
        numero_donaciones: f.n,
        total_euros: euros(f.total),
      }));
      return texto({
        numero_donaciones: global.n,
        total_global_euros: euros(global.total),
        por_ejercicio: porEjercicio,
      });
    } catch (e) {
      return fallo(e);
    } finally {
      db?.close();
    }
  },
);

servidor.registerTool(
  'listar_donantes',
  {
    description:
      'Lista donantes (id, tipo, nombre y NIF enmascarado). Parámetro opcional limite: entero 1-100 (por defecto 100).',
    inputSchema: { limite: z.number().int().min(1).max(100).optional() },
    annotations: { readOnlyHint: true },
  },
  async ({ limite }) => {
    let db;
    try {
      const n = limite ?? 100;
      if (!Number.isInteger(n) || n < 1 || n > 100) {
        throw new Error('El parámetro "limite" debe ser un entero entre 1 y 100.');
      }
      db = abrirBase(SQL);
      const filas = consultar(db, SQL_DONANTES, [n]).map((f) => ({
        id: f.id,
        tipo: f.tipo,
        nombre: f.nombre,
        nif: f.nif_enmascarado,
      }));
      return texto({ donantes: filas });
    } catch (e) {
      return fallo(e);
    } finally {
      db?.close();
    }
  },
);

await servidor.connect(new StdioServerTransport());
