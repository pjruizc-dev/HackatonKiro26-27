/**
 * Preferencias de accesibilidad (alto contraste, escala de texto) y lectura en voz alta.
 * Sin dependencias de React. Requisitos 16.11-16.14.
 */

const PREFIJO = 'kirodonaciones.';
const CLAVE_CONTRASTE = `${PREFIJO}altoContraste`;
const CLAVE_ESCALA = `${PREFIJO}escalaTexto`;

export const ESCALAS_PERMITIDAS = [100, 125, 150, 200] as const;
export type EscalaTexto = (typeof ESCALAS_PERMITIDAS)[number];

export const ESCALA_POR_DEFECTO: EscalaTexto = 100;

export interface Preferencias {
  altoContraste: boolean;
  escalaTexto: EscalaTexto;
}

function leerClave(clave: string): unknown {
  try {
    const bruto = window.localStorage.getItem(clave);
    return bruto === null ? undefined : JSON.parse(bruto);
  } catch {
    return undefined;
  }
}

function escribirClave(clave: string, valor: unknown): void {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // almacenamiento no disponible: se ignora
  }
}

function normalizarEscala(valor: unknown): EscalaTexto {
  return (ESCALAS_PERMITIDAS as readonly unknown[]).includes(valor)
    ? (valor as EscalaTexto)
    : ESCALA_POR_DEFECTO;
}

export function leerAltoContraste(): boolean {
  return leerClave(CLAVE_CONTRASTE) === true;
}

export function leerEscalaTexto(): EscalaTexto {
  return normalizarEscala(leerClave(CLAVE_ESCALA));
}

export function leerPreferencias(): Preferencias {
  return { altoContraste: leerAltoContraste(), escalaTexto: leerEscalaTexto() };
}

export function guardarAltoContraste(valor: boolean): void {
  escribirClave(CLAVE_CONTRASTE, valor === true);
}

export function guardarEscalaTexto(valor: number): void {
  escribirClave(CLAVE_ESCALA, normalizarEscala(valor));
}

/** Aplica las preferencias guardadas al elemento raíz del documento. */
export function aplicarPreferencias(): void {
  const raiz = document.documentElement;
  const { altoContraste, escalaTexto } = leerPreferencias();
  raiz.classList.toggle('alto-contraste', altoContraste);
  raiz.style.setProperty('--escala-texto', `${escalaTexto}%`);
  raiz.style.fontSize = `${escalaTexto}%`;
}

/** Llamar al arrancar la aplicación. */
export function iniciarPreferencias(): void {
  aplicarPreferencias();
}

// ---------------------------------------------------------------------------
// Lectura en voz alta
// ---------------------------------------------------------------------------

export function vozDisponible(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function elegirVozEspanola(): SpeechSynthesisVoice | undefined {
  const voces = window.speechSynthesis.getVoices();
  return (
    voces.find((v) => v.lang.toLowerCase() === 'es-es') ??
    voces.find((v) => v.lang.toLowerCase().startsWith('es'))
  );
}

/** Lee `texto` en voz alta, cancelando cualquier lectura previa. `onFin` se invoca al terminar o fallar. */
export function leerEnVozAlta(texto: string, onFin?: () => void): void {
  if (!vozDisponible()) return;
  const sintetizador = window.speechSynthesis;
  sintetizador.cancel();
  if (texto.trim() === '') return;
  const locucion = new SpeechSynthesisUtterance(texto);
  locucion.lang = 'es-ES';
  const voz = elegirVozEspanola();
  if (voz) locucion.voice = voz;
  if (onFin) {
    locucion.onend = () => onFin();
    locucion.onerror = () => onFin();
  }
  sintetizador.speak(locucion);
}

export function detenerLectura(): void {
  if (vozDisponible()) window.speechSynthesis.cancel();
}
