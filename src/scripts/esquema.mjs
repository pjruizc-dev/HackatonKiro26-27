// Esquema SQL compartido por el generador de la base y por el resto de scripts.
// Los importes se guardan siempre en céntimos enteros.

export const CREAR_ENTIDAD = `CREATE TABLE IF NOT EXISTS entidad (
  id INTEGER PRIMARY KEY,
  denominacion TEXT NOT NULL,
  nif TEXT NOT NULL,
  domicilio TEXT NOT NULL,
  acogida_ley_49 INTEGER NOT NULL CHECK (acogida_ley_49 IN (0, 1))
)`;

export const CREAR_DONANTES = `CREATE TABLE IF NOT EXISTS donantes (
  id INTEGER PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('FISICA', 'JURIDICA')),
  nombre TEXT NOT NULL,
  nif TEXT NOT NULL UNIQUE,
  domicilio TEXT NOT NULL,
  consentimiento_fecha TEXT NOT NULL,
  version_privacidad TEXT NOT NULL
)`;

export const CREAR_DONACIONES = `CREATE TABLE IF NOT EXISTS donaciones (
  id INTEGER PRIMARY KEY,
  donante_id INTEGER NOT NULL REFERENCES donantes(id) ON DELETE CASCADE,
  entidad_id INTEGER NOT NULL REFERENCES entidad(id),
  fecha TEXT NOT NULL,
  importe_centimos INTEGER NOT NULL CHECK (importe_centimos > 0),
  forma_pago TEXT NOT NULL,
  destino TEXT NOT NULL
)`;

export const CREAR_CERTIFICADOS = `CREATE TABLE IF NOT EXISTS certificados (
  id INTEGER PRIMARY KEY,
  numero INTEGER NOT NULL UNIQUE,
  donacion_id INTEGER NOT NULL UNIQUE REFERENCES donaciones(id) ON DELETE CASCADE,
  fecha_emision TEXT NOT NULL,
  codigo_integridad TEXT NOT NULL
)`;

export const PRAGMA_CLAVES_FORANEAS = 'PRAGMA foreign_keys = ON';

export const SENTENCIAS_ESQUEMA = [
  CREAR_ENTIDAD,
  CREAR_DONANTES,
  CREAR_DONACIONES,
  CREAR_CERTIFICADOS,
];
