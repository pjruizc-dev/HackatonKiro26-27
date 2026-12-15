import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { exportarDonanteJson } from '../services/db';
import type { Donante } from '../types';

const CLASE_BOTON =
  'inline-flex min-h-11 min-w-11 items-center gap-2 rounded border-2 px-3 font-medium focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';
const CLASE_EXPORTAR = `${CLASE_BOTON} border-blue-900 bg-white text-blue-900`;
const CLASE_BORRAR = `${CLASE_BOTON} border-red-900 bg-white text-red-900`;

/** Descarga el JSON del donante con un nombre sin datos personales. */
export function descargarJsonDonante(id: number): void {
  const datos = exportarDonanteJson(id);
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `donante-${id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface AccionesDonanteProps {
  donante: Donante;
  /** Se llama con el donante y el botón que abrió el diálogo (para devolver el foco). */
  onPedirBorrado: (donante: Donante, origen: HTMLButtonElement) => void;
  onError: (mensaje: string) => void;
}

export function AccionesDonante({ donante, onPedirBorrado, onError }: AccionesDonanteProps) {
  const exportar = () => {
    try {
      descargarJsonDonante(donante.id);
    } catch {
      onError('No se han podido exportar los datos del donante.');
    }
  };
  return (
    <>
      <button
        type="button"
        aria-label={`Exportar datos (JSON) de ${donante.nombre}`}
        onClick={exportar}
        className={CLASE_EXPORTAR}
      >
        <Download aria-hidden="true" className="size-5 shrink-0" />
        Exportar datos (JSON)
      </button>
      <button
        type="button"
        aria-label={`Borrar donante ${donante.nombre}`}
        onClick={(e) => onPedirBorrado(donante, e.currentTarget)}
        className={CLASE_BORRAR}
      >
        <Trash2 aria-hidden="true" className="size-5 shrink-0" />
        Borrar donante
      </button>
    </>
  );
}

interface DialogoBorrarDonanteProps {
  donante: Donante;
  onCancelar: () => void;
  onConfirmar: () => void;
}

/** Diálogo de confirmación accesible. El foco inicial está en Cancelar. */
export function DialogoBorrarDonante({
  donante,
  onCancelar,
  onConfirmar,
}: DialogoBorrarDonanteProps) {
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const confirmarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelarRef.current?.focus();
  }, []);

  const alPulsarTecla = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      onCancelar();
    } else if (ev.key === 'Tab') {
      // Mantiene el foco dentro del diálogo.
      const primero = cancelarRef.current;
      const ultimo = confirmarRef.current;
      if (ev.shiftKey && document.activeElement === primero) {
        ev.preventDefault();
        ultimo?.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primero?.focus();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="borrar-donante-titulo"
        aria-describedby="borrar-donante-descripcion"
        onKeyDown={alPulsarTecla}
        className="w-full max-w-prose space-y-4 rounded border-2 border-gray-900 bg-white p-6 text-gray-900"
      >
        <h2 id="borrar-donante-titulo" className="text-xl font-bold">
          ¿Borrar a {donante.nombre}?
        </h2>
        <div id="borrar-donante-descripcion" className="space-y-2">
          <p>Se borrarán los datos de este donante.</p>
          <p>
            También se borrarán todas sus donaciones y todos sus certificados. No se puede deshacer.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            ref={cancelarRef}
            type="button"
            onClick={onCancelar}
            className={`${CLASE_BOTON} border-blue-900 bg-blue-900 text-white`}
          >
            Cancelar
          </button>
          <button
            ref={confirmarRef}
            type="button"
            onClick={onConfirmar}
            className={`${CLASE_BOTON} border-red-900 bg-red-900 text-white`}
          >
            Sí, borrar donante
          </button>
        </div>
      </div>
    </div>
  );
}
