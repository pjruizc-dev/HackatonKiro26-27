import { Database } from 'lucide-react';

const H1 = 'mb-4 text-2xl font-bold';

export function VistaInicio() {
  return (
    <section aria-labelledby="titulo-inicio">
      <h1 id="titulo-inicio" className={H1}>
        Bienvenida a KiroDonaciones
      </h1>
      <p className="mb-4 max-w-prose text-lg">
        Esta aplicación ayuda a una entidad sin ánimo de lucro a registrar donaciones. También
        permite emitir certificados fiscales.
      </p>
      <p
        className="flex max-w-prose items-start gap-3 rounded border-2 border-blue-900 bg-blue-50 p-4"
        role="note"
      >
        <Database aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-blue-900" />
        <span>
          <strong>Datos 100 % sintéticos.</strong> Todos los nombres, NIF y direcciones son
          inventados. No corresponden a personas reales.
        </span>
      </p>
    </section>
  );
}

export function VistaAvisoLegal() {
  return (
    <section aria-labelledby="titulo-aviso">
      <h1 id="titulo-aviso" className={H1}>
        Aviso Legal
      </h1>
      <p className="max-w-prose">
        Este texto es orientativo y pertenece a un prototipo. No tiene validez legal. El contenido
        definitivo se añadirá más adelante.
      </p>
    </section>
  );
}

export function VistaPrivacidad() {
  return (
    <section aria-labelledby="titulo-privacidad">
      <h1 id="titulo-privacidad" className={H1}>
        Política de Privacidad
      </h1>
      <p className="max-w-prose">
        Este texto es orientativo y pertenece a un prototipo. No tiene validez legal. Los datos son
        sintéticos y se guardan solo en este navegador. El contenido definitivo se añadirá más
        adelante.
      </p>
    </section>
  );
}
