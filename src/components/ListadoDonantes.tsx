import { useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { listarDonantes } from '../services/db';
import { enmascararNif } from '../services/enmascarar';
import type { Donante } from '../types';

interface ListadoDonantesProps {
  /** Contador que cambia cuando hay que volver a leer los donantes. */
  refrescar?: number;
  /** Zona de acciones por donante (la tarea 4.3 añade Exportar JSON y Borrar). */
  acciones?: (donante: Donante) => ReactNode;
}

const CLASE_BOTON =
  'inline-flex min-h-11 min-w-11 items-center gap-2 rounded border-2 border-blue-900 bg-white px-3 font-medium text-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 aria-pressed:bg-blue-900 aria-pressed:text-white';

const CLASE_CELDA =
  'block px-3 py-1 before:block before:text-sm before:font-bold before:text-gray-700 before:content-[attr(data-etiqueta)] md:table-cell md:py-3 md:before:hidden md:align-top';

interface FilaDonanteProps {
  donante: Donante;
  nifVisible: boolean;
  onAlternarNif: (id: number) => void;
  acciones?: (donante: Donante) => ReactNode;
}

/** Fila de un donante: celda de tabla en md+, tarjeta en pantallas pequeñas. */
export function FilaDonante({ donante, nifVisible, onAlternarNif, acciones }: FilaDonanteProps) {
  const tipo = donante.tipo === 'FISICA' ? 'Persona física' : 'Persona jurídica';
  return (
    <tr className="mb-4 block rounded border-2 border-gray-700 bg-white py-2 md:mb-0 md:table-row md:rounded-none md:border-0 md:border-b md:border-gray-400">
      <td data-etiqueta="Tipo" className={CLASE_CELDA}>
        {tipo}
      </td>
      <th scope="row" data-etiqueta="Nombre" className={`${CLASE_CELDA} text-left font-medium`}>
        {donante.nombre}
      </th>
      <td data-etiqueta="NIF" className={`${CLASE_CELDA} break-all`}>
        <span className="font-mono">{nifVisible ? donante.nif : enmascararNif(donante.nif)}</span>
        <div className="mt-1">
          <button
            type="button"
            aria-pressed={nifVisible}
            aria-label={`${nifVisible ? 'Ocultar NIF' : 'Mostrar NIF completo'} de ${donante.nombre}`}
            onClick={() => onAlternarNif(donante.id)}
            className={CLASE_BOTON}
          >
            {nifVisible ? (
              <EyeOff aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <Eye aria-hidden="true" className="size-5 shrink-0" />
            )}
            {nifVisible ? 'Ocultar NIF' : 'Mostrar NIF completo'}
          </button>
        </div>
      </td>
      <td data-etiqueta="Domicilio" className={`${CLASE_CELDA} break-words`}>
        {donante.domicilio}
      </td>
      <td data-etiqueta="Acciones" className={CLASE_CELDA}>
        <div className="flex flex-wrap gap-2">{acciones?.(donante)}</div>
      </td>
    </tr>
  );
}

export function ListadoDonantes({ refrescar = 0, acciones }: ListadoDonantesProps) {
  const [lectura, setLectura] = useState(refrescar);
  const [donantes, setDonantes] = useState<Donante[]>(listarDonantes);
  const [visibles, setVisibles] = useState<ReadonlySet<number>>(new Set());

  // Al cambiar el contador se relee la BD y se vuelven a ocultar todos los NIF.
  if (lectura !== refrescar) {
    setLectura(refrescar);
    setDonantes(listarDonantes());
    setVisibles(new Set());
  }

  const alternar = (id: number) =>
    setVisibles((previo) => {
      const nuevo = new Set(previo);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });

  return (
    <section aria-labelledby="titulo-listado-donantes" className="space-y-3">
      <h2 id="titulo-listado-donantes" className="text-xl font-bold">
        Donantes registrados
      </h2>
      {donantes.length === 0 ? (
        <p className="rounded border-2 border-gray-700 bg-gray-50 p-4">
          Todavía no hay donantes. Rellena el formulario de arriba para añadir el primero.
        </p>
      ) : (
        <table className="block w-full md:table md:border-collapse">
          <caption className="mb-2 text-left text-gray-900">
            Lista de donantes. El NIF se muestra oculto salvo que pulses el botón.
          </caption>
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr className="md:table-row">
              <th scope="col" className="px-3 py-2 text-left md:border-b-2 md:border-gray-700">
                Tipo
              </th>
              <th scope="col" className="px-3 py-2 text-left md:border-b-2 md:border-gray-700">
                Nombre
              </th>
              <th scope="col" className="px-3 py-2 text-left md:border-b-2 md:border-gray-700">
                NIF
              </th>
              <th scope="col" className="px-3 py-2 text-left md:border-b-2 md:border-gray-700">
                Domicilio
              </th>
              <th scope="col" className="px-3 py-2 text-left md:border-b-2 md:border-gray-700">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {donantes.map((d) => (
              <FilaDonante
                key={d.id}
                donante={d}
                nifVisible={visibles.has(d.id)}
                onAlternarNif={alternar}
                acciones={acciones}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
