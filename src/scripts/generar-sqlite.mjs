// Genera data/donaciones.sqlite (y public/data/donaciones.sqlite) desde data/datos-sinteticos.json.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { PRAGMA_CLAVES_FORANEAS, SENTENCIAS_ESQUEMA } from './esquema.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RUTA_JSON = resolve(RAIZ, 'data', 'datos-sinteticos.json');
const RUTA_DB = resolve(RAIZ, 'data', 'donaciones.sqlite');
const RUTA_PUBLICA = resolve(RAIZ, 'public', 'data', 'donaciones.sqlite');
const ID_ENTIDAD = 1;

function fallar(mensaje) {
  console.error(`Error: ${mensaje}`);
  process.exit(1);
}

const esTexto = (v) => typeof v === 'string' && v.trim() !== '';
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

function cargarDatos() {
  let datos;
  try {
    datos = JSON.parse(readFileSync(RUTA_JSON, 'utf8'));
  } catch (e) {
    if (e && e.code === 'ENOENT') {
      fallar(`No se encuentra el archivo de datos: ${RUTA_JSON}`);
    }
    fallar(`El archivo data/datos-sinteticos.json no es un JSON válido (${e.message}).`);
  }
  if (!esObjeto(datos)) fallar('El JSON debe ser un objeto con entidad, donantes y donaciones.');

  const { entidad, donantes, donaciones } = datos;
  if (
    !esObjeto(entidad) ||
    !esTexto(entidad.denominacion) ||
    !esTexto(entidad.nif) ||
    !esTexto(entidad.domicilio) ||
    typeof entidad.acogida_ley_49 !== 'boolean'
  ) {
    fallar('La sección "entidad" es inválida o está incompleta.');
  }
  if (!Array.isArray(donantes) || donantes.length === 0) {
    fallar('La sección "donantes" debe ser una lista no vacía.');
  }
  if (!Array.isArray(donaciones)) fallar('La sección "donaciones" debe ser una lista.');

  const idsDonantes = new Set();
  for (const [i, d] of donantes.entries()) {
    if (
      !esObjeto(d) ||
      !Number.isInteger(d.id) ||
      !['FISICA', 'JURIDICA'].includes(d.tipo) ||
      !esTexto(d.nombre) ||
      !esTexto(d.nif) ||
      !esTexto(d.domicilio) ||
      !esTexto(d.consentimiento_fecha) ||
      !esTexto(d.version_privacidad)
    ) {
      fallar(`El donante en la posición ${i} es inválido o está incompleto.`);
    }
    if (idsDonantes.has(d.id)) fallar(`El id de donante ${d.id} está repetido.`);
    idsDonantes.add(d.id);
  }

  const idsDonaciones = new Set();
  for (const [i, n] of donaciones.entries()) {
    if (
      !esObjeto(n) ||
      !Number.isInteger(n.id) ||
      !Number.isInteger(n.donante_id) ||
      !esFecha(n.fecha) ||
      typeof n.importe !== 'number' ||
      !Number.isFinite(n.importe) ||
      n.importe <= 0 ||
      !esTexto(n.forma_pago) ||
      !esTexto(n.destino)
    ) {
      fallar(`La donación en la posición ${i} es inválida o está incompleta.`);
    }
    if (idsDonaciones.has(n.id)) fallar(`El id de donación ${n.id} está repetido.`);
    idsDonaciones.add(n.id);
    if (!idsDonantes.has(n.donante_id)) {
      fallar(`La donación ${n.id} referencia un donante inexistente (${n.donante_id}).`);
    }
  }
  return datos;
}

async function main() {
  const { entidad, donantes, donaciones } = cargarDatos();
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  try {
    db.run(PRAGMA_CLAVES_FORANEAS);
    for (const sentencia of SENTENCIAS_ESQUEMA) db.run(sentencia);

    db.run('BEGIN');
    db.run(
      'INSERT INTO entidad (id, denominacion, nif, domicilio, acogida_ley_49) VALUES (?, ?, ?, ?, ?)',
      [ID_ENTIDAD, entidad.denominacion, entidad.nif, entidad.domicilio, entidad.acogida_ley_49 ? 1 : 0],
    );
    for (const d of donantes) {
      db.run(
        'INSERT INTO donantes (id, tipo, nombre, nif, domicilio, consentimiento_fecha, version_privacidad) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [d.id, d.tipo, d.nombre, d.nif, d.domicilio, d.consentimiento_fecha, d.version_privacidad],
      );
    }
    for (const n of donaciones) {
      db.run(
        'INSERT INTO donaciones (id, donante_id, entidad_id, fecha, importe_centimos, forma_pago, destino) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [n.id, n.donante_id, ID_ENTIDAD, n.fecha, Math.round(n.importe * 100), n.forma_pago, n.destino],
      );
    }
    db.run('COMMIT');

    const bytes = db.export();
    mkdirSync(dirname(RUTA_DB), { recursive: true });
    writeFileSync(RUTA_DB, bytes);
    mkdirSync(dirname(RUTA_PUBLICA), { recursive: true });
    copyFileSync(RUTA_DB, RUTA_PUBLICA);
  } catch (e) {
    fallar(`No se pudo generar la base de datos: ${e.message}`);
  } finally {
    db.close();
  }
  console.log(
    `Base generada: ${donantes.length} donantes, ${donaciones.length} donaciones.\n` +
      `  ${RUTA_DB}\n  ${RUTA_PUBLICA}`,
  );
}

main();
