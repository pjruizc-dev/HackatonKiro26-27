import { useEffect, useState } from 'react';
import { Contrast, Minus, Plus, Square, Volume2 } from 'lucide-react';
import {
  ESCALAS_PERMITIDAS,
  aplicarPreferencias,
  detenerLectura,
  guardarAltoContraste,
  guardarEscalaTexto,
  leerAltoContraste,
  leerEscalaTexto,
  leerEnVozAlta,
  vozDisponible,
  type EscalaTexto,
} from '../services/preferencias';

const FOCO = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';
const BOTON = `inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded bg-white px-2 text-sm font-medium text-blue-900 ring-1 ring-blue-900 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 ${FOCO}`;
const LIMITE_LECTURA = 20000;

export function ControlesAccesibilidad() {
  const [alto, setAlto] = useState<boolean>(() => leerAltoContraste());
  const [escala, setEscala] = useState<EscalaTexto>(() => leerEscalaTexto());
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const voz = vozDisponible();

  useEffect(() => () => detenerLectura(), []);

  const alternarContraste = () => {
    const nuevo = !alto;
    guardarAltoContraste(nuevo);
    aplicarPreferencias();
    setAlto(nuevo);
    setAviso(nuevo ? 'Alto contraste activado' : 'Alto contraste desactivado');
  };

  const cambiarEscala = (valor: number) => {
    guardarEscalaTexto(valor);
    aplicarPreferencias();
    const nueva = leerEscalaTexto();
    setEscala(nueva);
    setAviso(`Tamaño de texto ${nueva}%`);
  };

  const paso = (delta: number) => {
    const i = ESCALAS_PERMITIDAS.indexOf(escala) + delta;
    const idx = Math.min(ESCALAS_PERMITIDAS.length - 1, Math.max(0, i));
    cambiarEscala(ESCALAS_PERMITIDAS[idx]);
  };

  const alternarLectura = () => {
    if (leyendo) {
      detenerLectura();
      setLeyendo(false);
      setAviso('Lectura detenida');
      return;
    }
    const texto = (document.querySelector('main')?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, LIMITE_LECTURA);
    if (texto === '') {
      setAviso('No hay contenido para leer');
      return;
    }
    setLeyendo(true);
    setAviso('Lectura en voz alta iniciada');
    leerEnVozAlta(texto, () => setLeyendo(false));
  };

  return (
    <div
      role="toolbar"
      aria-label="Opciones de accesibilidad"
      className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 md:w-auto md:justify-end"
    >
      <button type="button" aria-pressed={alto} onClick={alternarContraste} className={BOTON}>
        <Contrast aria-hidden="true" className="h-5 w-5" />
        Alto contraste
      </button>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => paso(-1)}
          disabled={escala === ESCALAS_PERMITIDAS[0]}
          className={BOTON}
        >
          <Minus aria-hidden="true" className="h-5 w-5" />
          <span className="sr-only">Reducir texto</span>
        </button>
        <span className="min-w-11 text-center text-sm font-medium">Texto {escala}%</span>
        <button
          type="button"
          onClick={() => paso(1)}
          disabled={escala === ESCALAS_PERMITIDAS[ESCALAS_PERMITIDAS.length - 1]}
          className={BOTON}
        >
          <Plus aria-hidden="true" className="h-5 w-5" />
          <span className="sr-only">Aumentar texto</span>
        </button>
      </div>

      <button
        type="button"
        onClick={alternarLectura}
        disabled={!voz}
        aria-disabled={!voz}
        className={BOTON}
      >
        {leyendo ? <Square aria-hidden="true" className="h-5 w-5" /> : <Volume2 aria-hidden="true" className="h-5 w-5" />}
        {leyendo ? 'Detener lectura' : 'Leer en voz alta'}
      </button>
      {!voz && (
        <span className="text-xs">Su navegador no admite la lectura en voz alta.</span>
      )}

      <div role="status" className="sr-only">
        {aviso}
      </div>
    </div>
  );
}
