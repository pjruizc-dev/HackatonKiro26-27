import type { Resultado } from '../types';

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CONTROL_CIF = 'JABCDEFGHI';
const ENTIDADES_CIF = 'ABCDEFGHJNPQRSUVW';
/** Entidades cuyo control es siempre letra. */
const CIF_SOLO_LETRA = 'NPQRSW';
/** Entidades cuyo control es siempre dígito. */
const CIF_SOLO_DIGITO = 'ABEH';

/** Mayúsculas, sin espacios ni guiones. */
export function normalizarNif(s: string): string {
  return s.toUpperCase().replace(/[\s-]/g, '');
}

function controlCifValido(n: string): boolean {
  const entidad = n[0];
  const digitos = n.slice(1, 8);
  const control = n[8];
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digitos[i]);
    if (i % 2 === 0) {
      const doble = d * 2;
      suma += Math.floor(doble / 10) + (doble % 10);
    } else {
      suma += d;
    }
  }
  const digitoControl = (10 - (suma % 10)) % 10;
  const letraControl = LETRAS_CONTROL_CIF[digitoControl];
  const esLetra = /[A-Z]/.test(control);
  if (CIF_SOLO_LETRA.includes(entidad) && !esLetra) return false;
  if (CIF_SOLO_DIGITO.includes(entidad) && esLetra) return false;
  return esLetra ? control === letraControl : control === String(digitoControl);
}

export function validarNif(s: string): Resultado<string> {
  const n = normalizarNif(typeof s === 'string' ? s : '');
  const error = (detalle: string): Resultado<string> => ({
    ok: false,
    error: `El NIF/NIE/CIF no es válido: ${detalle}.`,
  });
  if (n === '') return error('es obligatorio');

  if (/^\d{8}[A-Z]$/.test(n)) {
    return LETRAS_DNI[Number(n.slice(0, 8)) % 23] === n[8]
      ? { ok: true, valor: n }
      : error('la letra de control del DNI es incorrecta');
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(n)) {
    const num = Number('XYZ'.indexOf(n[0]) + n.slice(1, 8));
    return LETRAS_DNI[num % 23] === n[8]
      ? { ok: true, valor: n }
      : error('la letra de control del NIE es incorrecta');
  }
  if (/^[A-Z]\d{7}[A-Z0-9]$/.test(n) && ENTIDADES_CIF.includes(n[0])) {
    return controlCifValido(n)
      ? { ok: true, valor: n }
      : error('el carácter de control del CIF es incorrecto');
  }
  return error('el formato no corresponde a un DNI, NIE o CIF');
}

/** Valida AAAA-MM-DD, calendario real y no posterior a `hoy`. */
export function validarFechaIso(s: string, hoy: Date): Resultado<string> {
  const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) {
    return { ok: false, error: 'La fecha debe tener el formato AAAA-MM-DD.' };
  }
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(a, mes - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== mes - 1 || f.getUTCDate() !== d) {
    return { ok: false, error: 'La fecha no existe en el calendario.' };
  }
  const hoyIso = `${String(hoy.getFullYear()).padStart(4, '0')}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  if (s > hoyIso) {
    return { ok: false, error: 'La fecha no puede ser posterior a hoy.' };
  }
  return { ok: true, valor: s };
}

/** Finito, mayor que 0 y con un máximo de 2 decimales. */
export function validarImporte(n: unknown): Resultado<number> {
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    return { ok: false, error: 'El importe debe ser un número válido.' };
  }
  if (n <= 0) {
    return { ok: false, error: 'El importe debe ser mayor que 0.' };
  }
  const cents = Math.round(n * 100);
  if (Math.abs(n * 100 - cents) > 1e-6 * Math.max(1, Math.abs(cents))) {
    return { ok: false, error: 'El importe admite como máximo 2 decimales.' };
  }
  return { ok: true, valor: n };
}

export function validarTextoObligatorio(s: string, campo: string): Resultado<string> {
  if (typeof s !== 'string' || s.trim() === '') {
    return { ok: false, error: `El campo ${campo} es obligatorio.` };
  }
  return { ok: true, valor: s };
}
