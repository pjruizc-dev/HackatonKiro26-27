import type { Resultado } from '../types/comun';
import type { Donacion } from '../types/donacion';
import type { Donante } from '../types/donante';
import type { Registro182 } from '../types/modelo182';
import { calcularFiscalDonante, importesAnualesDonante } from './fiscal';
import { obtenerParametros } from './parametros-fiscales';

const CLAVE_DONATIVO = 'A';
const AVISO = 'borrador orientativo, no sustituye la presentación oficial';

const anioDe = (fecha: string): number => Number.parseInt(fecha.slice(0, 4), 10);

/** Agrupa las donaciones del ejercicio por donante y calcula los registros del Modelo 182. */
export function generarModelo182(
  donaciones: Donacion[],
  donantes: Donante[],
  ejercicio: number,
): Resultado<{ registros: Registro182[]; total: number }> {
  const params = obtenerParametros(ejercicio);
  if (!params.ok) return params;

  const centimosPorDonante = new Map<number, number>();
  for (const d of donaciones) {
    if (anioDe(d.fecha) !== ejercicio) continue;
    centimosPorDonante.set(d.donanteId, (centimosPorDonante.get(d.donanteId) ?? 0) + d.importeCentimos);
  }

  const registros: Registro182[] = [];
  let totalCentimos = 0;
  for (const [donanteId, centimos] of centimosPorDonante) {
    const donante = donantes.find((x) => x.id === donanteId);
    if (!donante) {
      return { ok: false, error: `No se encuentra el donante con identificador ${donanteId}.` };
    }
    const fiscal = calcularFiscalDonante(donante.tipo, importesAnualesDonante(donaciones, donanteId), ejercicio);
    if (!fiscal.ok) return fiscal;
    totalCentimos += centimos;
    registros.push({
      nif: donante.nif,
      nombre: donante.nombre,
      tipoDonante: donante.tipo,
      claveDonativo: CLAVE_DONATIVO,
      naturaleza: donante.tipo === 'FISICA' ? 'Persona física' : 'Persona jurídica',
      importe: centimos / 100,
      porcentajeDeduccion: fiscal.valor.porcentajeEfectivo,
      deduccion: fiscal.valor.deduccion,
      recurrente: fiscal.valor.recurrente,
    });
  }

  registros.sort((a, b) => (a.nif < b.nif ? -1 : a.nif > b.nif ? 1 : 0));
  return { ok: true, valor: { registros, total: totalCentimos / 100 } };
}

const CABECERA = [
  'NIF',
  'Nombre o razón social',
  'Tipo de donante',
  'Clave de donativo',
  'Naturaleza',
  'Importe (€)',
  'Porcentaje de deducción (%)',
  'Deducción (€)',
  'Recurrente',
];

const numeroCsv = (n: number, decimales: number): string => n.toFixed(decimales).replace('.', ',');

function textoCsv(valor: string): string {
  let v = /^[=+\-@]/.test(valor) ? `'${valor}` : valor;
  v = v.replace(/"/g, '""');
  return /[";\r\n]/.test(v) || v !== valor ? `"${v}"` : v;
}

/** CSV con separador ';', coma decimal, BOM UTF-8 y saltos \r\n. */
export function exportarModelo182Csv(registros: Registro182[]): string {
  const filas = registros.map((r) =>
    [
      textoCsv(r.nif),
      textoCsv(r.nombre),
      textoCsv(r.tipoDonante),
      textoCsv(r.claveDonativo),
      textoCsv(r.naturaleza),
      numeroCsv(r.importe, 2),
      numeroCsv(r.porcentajeDeduccion * 100, 2),
      numeroCsv(r.deduccion, 2),
      r.recurrente ? 'Sí' : 'No',
    ].join(';'),
  );
  return '\uFEFF' + [CABECERA.map(textoCsv).join(';'), ...filas].join('\r\n') + '\r\n';
}

/** JSON del borrador, sin fecha de generación para que sea determinista. */
export function exportarModelo182Json(ejercicio: number, registros: Registro182[], total: number): string {
  return JSON.stringify({ aviso: AVISO, ejercicio, total, registros }, null, 2);
}
