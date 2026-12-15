import { Database } from 'lucide-react';
import { TextoAvisoLegal, TextoPrivacidad } from './TextosLegales';

const H1 = 'mb-4 text-2xl font-bold';

export function VistaInicio() {
  return (
    <section aria-labelledby="titulo-inicio">
      <h1 id="titulo-inicio" className={H1}>
        Bienvenida a KiroDonaciones
      </h1>
      <p
        className="mb-6 flex max-w-prose items-start gap-3 rounded border-2 border-blue-900 bg-blue-50 p-4 text-lg text-blue-950"
        role="note"
      >
        <Database aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-blue-900" />
        <span>
          <strong>Datos 100 % sintéticos.</strong> Todos los nombres, NIF y direcciones son
          inventados. No hay personas reales ni NIF reales en esta aplicación.
        </span>
      </p>
      <p className="mb-3 max-w-prose text-lg">
        Esta aplicación ayuda a una entidad sin ánimo de lucro a gestionar sus donaciones. Con ella
        puedes:
      </p>
      <ul className="max-w-prose list-disc space-y-1 pl-6 text-lg">
        <li>Ver y editar la ficha de la entidad.</li>
        <li>Dar de alta, listar, exportar y borrar donantes.</li>
        <li>Registrar y consultar donaciones.</li>
        <li>Emitir certificados de donación.</li>
        <li>Probar el simulador fiscal.</li>
        <li>Consultar la información del Modelo 182.</li>
      </ul>
    </section>
  );
}

export function VistaAvisoLegal() {
  return <TextoAvisoLegal />;
}

export function VistaPrivacidad() {
  return <TextoPrivacidad />;
}
