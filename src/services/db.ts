import initSqlJs from 'sql.js';
import type { Database, SqlJsStatic, SqlValue } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { PRAGMA_CLAVES_FORANEAS, SENTENCIAS_ESQUEMA } from '../scripts/esquema.mjs';
import type {
  Certificado,
  Donacion,
  Donante,
  DonanteExportado,
  Entidad,
  FiltroDonaciones,
  NuevaDonacion,
  NuevoCertificado,
  NuevoDonante,
  Resultado,
} from '../types';
import {
  normalizarNif,
  validarFechaIso,
  validarNif,
  validarTextoObligatorio,
} from './validadores';

/** Clave de localStorage con la base serializada en base64. */
export const CLAVE_LOCALSTORAGE = 'kirodonaciones.db';
export const VERSION_PRIVACIDAD = 'v1.0';
const ID_ENTIDAD = 1;

type Fila = Record<string, SqlValue>;

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;
const oyentesError = new Set<(mensaje: string) => void>();

// ---------------------------------------------------------------------------
// SQL constante. Nunca se concatenan valores: todo va por parámetros `?`.
// ---------------------------------------------------------------------------
const SQL_ENTIDAD_OBTENER =
  'SELECT id, denominacion, nif, domicilio, acogida_ley_49 FROM entidad WHERE id = ?';
const SQL_ENTIDAD_GUARDAR = `INSERT INTO entidad (id, denominacion, nif, domicilio, acogida_ley_49)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET denominacion = excluded.denominacion, nif = excluded.nif,
    domicilio = excluded.domicilio, acogida_ley_49 = excluded.acogida_ley_49`;
const COLUMNAS_DONANTE = 'id, tipo, nombre, nif, domicilio, consentimiento_fecha, version_privacidad';
const SQL_DONANTES_LISTAR = `SELECT ${COLUMNAS_DONANTE} FROM donantes ORDER BY nombre, id`;
const SQL_DONANTE_POR_ID = `SELECT ${COLUMNAS_DONANTE} FROM donantes WHERE id = ?`;
const SQL_DONANTE_POR_NIF = 'SELECT id FROM donantes WHERE nif = ?';
const SQL_DONANTE_INSERTAR =
  'INSERT INTO donantes (tipo, nombre, nif, domicilio, consentimiento_fecha, version_privacidad) VALUES (?, ?, ?, ?, ?, ?)';
const SQL_DONANTE_BORRAR = 'DELETE FROM donantes WHERE id = ?';
const COLUMNAS_DONACION =
  'id, donante_id, entidad_id, fecha, importe_centimos, forma_pago, destino';
const SQL_DONACIONES_LISTAR = `SELECT ${COLUMNAS_DONACION} FROM donaciones
  WHERE (? IS NULL OR substr(fecha, 1, 4) = ?) AND (? IS NULL OR donante_id = ?)
  ORDER BY fecha, id`;
const SQL_DONACION_POR_ID = `SELECT ${COLUMNAS_DONACION} FROM donaciones WHERE id = ?`;
const SQL_DONACION_INSERTAR =
  'INSERT INTO donaciones (donante_id, entidad_id, fecha, importe_centimos, forma_pago, destino) VALUES (?, ?, ?, ?, ?, ?)';
const COLUMNAS_CERTIFICADO = 'id, numero, donacion_id, fecha_emision, codigo_integridad';
const SQL_CERTIFICADOS_LISTAR = `SELECT ${COLUMNAS_CERTIFICADO} FROM certificados ORDER BY numero`;
const SQL_CERTIFICADO_POR_ID = `SELECT ${COLUMNAS_CERTIFICADO} FROM certificados WHERE id = ?`;
const SQL_CERTIFICADO_POR_DONACION = `SELECT ${COLUMNAS_CERTIFICADO} FROM certificados WHERE donacion_id = ?`;
const SQL_CERTIFICADOS_DE_DONANTE = `SELECT c.id, c.numero, c.donacion_id, c.fecha_emision, c.codigo_integridad
  FROM certificados c JOIN donaciones d ON d.id = c.donacion_id
  WHERE d.donante_id = ? ORDER BY c.numero`;
const SQL_CERTIFICADO_INSERTAR =
  'INSERT INTO certificados (numero, donacion_id, fecha_emision, codigo_integridad) VALUES (?, ?, ?, ?)';
const SQL_CERTIFICADO_SIGUIENTE = 'SELECT COALESCE(MAX(numero), 0) + 1 AS siguiente FROM certificados';
const SQL_ULTIMO_ID = 'SELECT last_insert_rowid() AS id';

// ---------------------------------------------------------------------------
// Utilidades internas
// ---------------------------------------------------------------------------

/** Única vía de acceso a SQLite. `sql` debe ser una constante del módulo; los valores van en `params`. */
function ejecutar(sql: string, params: SqlValue[] = []): Fila[] {
  if (!db) throw new Error('La base de datos no está iniciada.');
  const sentencia = db.prepare(sql);
  try {
    sentencia.bind(params);
    const filas: Fila[] = [];
    while (sentencia.step()) filas.push(sentencia.getAsObject());
    return filas;
  } finally {
    sentencia.free();
  }
}

function bytesABase64(bytes: Uint8Array): string {
  let binario = '';
  const bloque = 0x8000;
  for (let i = 0; i < bytes.length; i += bloque) {
    binario += String.fromCharCode(...bytes.subarray(i, i + bloque));
  }
  return btoa(binario);
}

function base64ABytes(texto: string): Uint8Array {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function notificarError(mensaje: string): void {
  for (const oyente of oyentesError) oyente(mensaje);
}

/** Permite a la interfaz mostrar los errores de persistencia. Devuelve la función para cancelar. */
export function suscribirErrores(oyente: (mensaje: string) => void): () => void {
  oyentesError.add(oyente);
  return () => {
    oyentesError.delete(oyente);
  };
}

function hoyIso(): string {
  const h = new Date();
  return `${String(h.getFullYear()).padStart(4, '0')}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
}

function mapearError(e: unknown): string {
  const texto = e instanceof Error ? e.message : String(e);
  if (/UNIQUE constraint failed: donantes\.nif/i.test(texto)) {
    return 'Ya existe un donante con ese NIF.';
  }
  if (/UNIQUE constraint failed: certificados\.numero/i.test(texto)) {
    return 'El número de certificado ya está en uso.';
  }
  if (/UNIQUE constraint failed: certificados\.donacion_id/i.test(texto)) {
    return 'Esta donación ya tiene un certificado emitido.';
  }
  if (/FOREIGN KEY constraint failed/i.test(texto)) {
    return 'El registro referenciado no existe.';
  }
  if (/CHECK constraint failed/i.test(texto)) {
    return 'Los datos no cumplen las restricciones de la base de datos.';
  }
  return `Error de base de datos: ${texto}`;
}

/** Guarda la base en localStorage. Si falla, conserva la memoria y avisa en español. */
function persistir(): void {
  try {
    if (!db) throw new Error('La base de datos no está iniciada.');
    localStorage.setItem(CLAVE_LOCALSTORAGE, bytesABase64(exportarBytes()));
  } catch {
    notificarError(
      'No se pudieron guardar los datos en el navegador (almacenamiento lleno o no disponible). Los cambios siguen en memoria hasta que cierres la página; exporta una copia de seguridad.',
    );
  }
}

/** `export()` de sql.js reinicia la conexión y pierde el PRAGMA, así que se reaplica. */
function exportarBytes(): Uint8Array {
  if (!db) throw new Error('La base de datos no está iniciada.');
  const bytes = db.export();
  db.run(PRAGMA_CLAVES_FORANEAS);
  return bytes;
}

function abrir(bytes: Uint8Array | null): Database {
  if (!SQL) throw new Error('El motor de base de datos no está cargado.');
  const nueva = bytes ? new SQL.Database(bytes) : new SQL.Database();
  nueva.run(PRAGMA_CLAVES_FORANEAS);
  for (const sentencia of SENTENCIAS_ESQUEMA) nueva.run(sentencia);
  return nueva;
}

async function descargarSemilla(): Promise<Uint8Array> {
  const url = `${import.meta.env.BASE_URL}data/donaciones.sqlite`;
  let respuesta: Response;
  try {
    respuesta = await fetch(url);
  } catch {
    throw new Error('No se pudo descargar la base de datos de ejemplo. Revisa tu conexión.');
  }
  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar la base de datos de ejemplo (error ${respuesta.status}).`);
  }
  return new Uint8Array(await respuesta.arrayBuffer());
}

async function cargarMotor(): Promise<void> {
  if (SQL) return;
  try {
    SQL = await initSqlJs({ locateFile: () => wasmUrl });
  } catch {
    throw new Error('No se pudo cargar el motor de base de datos (WebAssembly).');
  }
}

function reemplazarBD(nueva: Database): void {
  const anterior = db;
  db = nueva;
  if (anterior) anterior.close();
}

// ---------------------------------------------------------------------------
// Conversión de filas
// ---------------------------------------------------------------------------
const aDonante = (f: Fila): Donante => ({
  id: Number(f.id),
  tipo: f.tipo === 'JURIDICA' ? 'JURIDICA' : 'FISICA',
  nombre: String(f.nombre),
  nif: String(f.nif),
  domicilio: String(f.domicilio),
  consentimientoFecha: String(f.consentimiento_fecha),
  versionPrivacidad: String(f.version_privacidad),
});

const aDonacion = (f: Fila): Donacion => ({
  id: Number(f.id),
  donanteId: Number(f.donante_id),
  entidadId: Number(f.entidad_id),
  fecha: String(f.fecha),
  importeCentimos: Number(f.importe_centimos),
  formaPago: String(f.forma_pago),
  destino: String(f.destino),
});

const aCertificado = (f: Fila): Certificado => ({
  id: Number(f.id),
  numero: Number(f.numero),
  donacionId: Number(f.donacion_id),
  fechaEmision: String(f.fecha_emision),
  codigoIntegridad: String(f.codigo_integridad),
});

function idInsertado(): number {
  return Number(ejecutar(SQL_ULTIMO_ID)[0].id);
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/**
 * Carga la base desde localStorage o, si no hay, desde /data/donaciones.sqlite.
 * Si falla, deja una base vacía en memoria y lanza un error en español.
 */
export async function iniciarBD(): Promise<void> {
  await cargarMotor();
  let aviso: string | null = null;
  const guardado = (() => {
    try {
      return localStorage.getItem(CLAVE_LOCALSTORAGE);
    } catch {
      aviso = 'No se pudo leer el almacenamiento del navegador.';
      return null;
    }
  })();

  if (guardado) {
    try {
      reemplazarBD(abrir(base64ABytes(guardado)));
      return;
    } catch {
      aviso = 'Los datos guardados en el navegador están dañados; se cargan los datos de ejemplo.';
    }
  }

  try {
    reemplazarBD(abrir(await descargarSemilla()));
    persistir();
    if (aviso) notificarError(aviso);
  } catch (e) {
    if (!db) reemplazarBD(abrir(null));
    throw e instanceof Error ? e : new Error('No se pudo iniciar la base de datos.');
  }
}

export function obtenerEntidad(): Entidad {
  const f = ejecutar(SQL_ENTIDAD_OBTENER, [ID_ENTIDAD])[0];
  if (!f) {
    return { id: ID_ENTIDAD, denominacion: '', nif: '', domicilio: '', acogidaLey49: false };
  }
  return {
    id: Number(f.id),
    denominacion: String(f.denominacion),
    nif: String(f.nif),
    domicilio: String(f.domicilio),
    acogidaLey49: Number(f.acogida_ley_49) === 1,
  };
}

export function guardarEntidad(e: Entidad): Resultado<void> {
  const nif = validarNif(e.nif);
  if (!nif.ok) return nif;
  const den = validarTextoObligatorio(e.denominacion, 'denominación');
  if (!den.ok) return den;
  const dom = validarTextoObligatorio(e.domicilio, 'domicilio');
  if (!dom.ok) return dom;
  try {
    ejecutar(SQL_ENTIDAD_GUARDAR, [
      ID_ENTIDAD,
      e.denominacion.trim(),
      nif.valor,
      e.domicilio.trim(),
      e.acogidaLey49 ? 1 : 0,
    ]);
  } catch (err) {
    return { ok: false, error: mapearError(err) };
  }
  persistir();
  return { ok: true, valor: undefined };
}

export function listarDonantes(): Donante[] {
  return ejecutar(SQL_DONANTES_LISTAR).map(aDonante);
}

export function obtenerDonante(id: number): Donante | null {
  const f = ejecutar(SQL_DONANTE_POR_ID, [id])[0];
  return f ? aDonante(f) : null;
}

export function crearDonante(d: NuevoDonante, consentimiento: boolean): Resultado<Donante> {
  if (consentimiento !== true) {
    return { ok: false, error: 'Es necesario el consentimiento del donante para registrar sus datos.' };
  }
  if (d.tipo !== 'FISICA' && d.tipo !== 'JURIDICA') {
    return { ok: false, error: 'El tipo de donante debe ser persona física o jurídica.' };
  }
  const nombre = validarTextoObligatorio(d.nombre, 'nombre');
  if (!nombre.ok) return nombre;
  const dom = validarTextoObligatorio(d.domicilio, 'domicilio');
  if (!dom.ok) return dom;
  const nif = validarNif(d.nif);
  if (!nif.ok) return nif;
  const nifNormalizado = normalizarNif(nif.valor);

  try {
    if (ejecutar(SQL_DONANTE_POR_NIF, [nifNormalizado]).length > 0) {
      return { ok: false, error: 'Ya existe un donante con ese NIF.' };
    }
    ejecutar(SQL_DONANTE_INSERTAR, [
      d.tipo,
      d.nombre.trim(),
      nifNormalizado,
      d.domicilio.trim(),
      hoyIso(),
      VERSION_PRIVACIDAD,
    ]);
    const id = idInsertado();
    persistir();
    const creado = obtenerDonante(id);
    if (!creado) return { ok: false, error: 'No se pudo recuperar el donante creado.' };
    return { ok: true, valor: creado };
  } catch (err) {
    return { ok: false, error: mapearError(err) };
  }
}

export function exportarDonanteJson(id: number): DonanteExportado {
  const donante = obtenerDonante(id);
  if (!donante) throw new Error('El donante indicado no existe.');
  return {
    donante,
    donaciones: listarDonaciones({ donanteId: id }),
    certificados: ejecutar(SQL_CERTIFICADOS_DE_DONANTE, [id]).map(aCertificado),
  };
}

/** Borra el donante y, por ON DELETE CASCADE, sus donaciones y certificados. */
export function borrarDonante(id: number): void {
  ejecutar(SQL_DONANTE_BORRAR, [id]);
  persistir();
}

export function listarDonaciones(f: FiltroDonaciones = {}): Donacion[] {
  const ejercicio = f.ejercicio === undefined ? null : String(f.ejercicio).padStart(4, '0');
  const donanteId = f.donanteId === undefined ? null : f.donanteId;
  return ejecutar(SQL_DONACIONES_LISTAR, [ejercicio, ejercicio, donanteId, donanteId]).map(aDonacion);
}

export function obtenerDonacion(id: number): Donacion | null {
  const f = ejecutar(SQL_DONACION_POR_ID, [id])[0];
  return f ? aDonacion(f) : null;
}

export function crearDonacion(d: NuevaDonacion): Resultado<Donacion> {
  const fecha = validarFechaIso(d.fecha, new Date());
  if (!fecha.ok) return fecha;
  if (!Number.isInteger(d.importeCentimos) || d.importeCentimos <= 0) {
    return { ok: false, error: 'El importe debe ser mayor que 0.' };
  }
  const forma = validarTextoObligatorio(d.formaPago, 'forma de pago');
  if (!forma.ok) return forma;
  const destino = validarTextoObligatorio(d.destino, 'destino');
  if (!destino.ok) return destino;

  try {
    if (!obtenerDonante(d.donanteId)) {
      return { ok: false, error: 'El donante indicado no existe.' };
    }
    ejecutar(SQL_DONACION_INSERTAR, [
      d.donanteId,
      d.entidadId,
      fecha.valor,
      d.importeCentimos,
      d.formaPago.trim(),
      d.destino.trim(),
    ]);
    const id = idInsertado();
    persistir();
    const creada = obtenerDonacion(id);
    if (!creada) return { ok: false, error: 'No se pudo recuperar la donación creada.' };
    return { ok: true, valor: creada };
  } catch (err) {
    return { ok: false, error: mapearError(err) };
  }
}

/** Siguiente número correlativo libre de certificado. */
export function siguienteNumeroCertificado(): number {
  return Number(ejecutar(SQL_CERTIFICADO_SIGUIENTE)[0].siguiente);
}

export function listarCertificados(): Certificado[] {
  return ejecutar(SQL_CERTIFICADOS_LISTAR).map(aCertificado);
}

export function obtenerCertificado(id: number): Certificado | null {
  const f = ejecutar(SQL_CERTIFICADO_POR_ID, [id])[0];
  return f ? aCertificado(f) : null;
}

export function obtenerCertificadoDeDonacion(donacionId: number): Certificado | null {
  const f = ejecutar(SQL_CERTIFICADO_POR_DONACION, [donacionId])[0];
  return f ? aCertificado(f) : null;
}

export function registrarCertificado(c: NuevoCertificado): Resultado<Certificado> {
  if (!Number.isInteger(c.numero) || c.numero <= 0) {
    return { ok: false, error: 'El número de certificado debe ser un entero positivo.' };
  }
  const fecha = validarFechaIso(c.fechaEmision, new Date());
  if (!fecha.ok) return fecha;
  if (!/^[0-9a-f]{64}$/.test(c.codigoIntegridad)) {
    return { ok: false, error: 'El código de integridad no es un SHA-256 válido.' };
  }
  try {
    if (!obtenerDonacion(c.donacionId)) {
      return { ok: false, error: 'La donación indicada no existe.' };
    }
    ejecutar(SQL_CERTIFICADO_INSERTAR, [c.numero, c.donacionId, fecha.valor, c.codigoIntegridad]);
    const id = idInsertado();
    persistir();
    const creado = obtenerCertificado(id);
    if (!creado) return { ok: false, error: 'No se pudo recuperar el certificado creado.' };
    return { ok: true, valor: creado };
  } catch (err) {
    return { ok: false, error: mapearError(err) };
  }
}

export function exportarJson(): string {
  return JSON.stringify(
    {
      entidad: obtenerEntidad(),
      donantes: listarDonantes(),
      donaciones: listarDonaciones(),
      certificados: listarCertificados(),
    },
    null,
    2,
  );
}

export function exportarSqlite(): Uint8Array {
  return exportarBytes();
}

/** Sustituye los datos por los de ejemplo. Si la descarga falla, se conserva la base actual. */
export async function restablecerDemo(): Promise<void> {
  await cargarMotor();
  const semilla = await descargarSemilla();
  reemplazarBD(abrir(semilla));
  persistir();
}
