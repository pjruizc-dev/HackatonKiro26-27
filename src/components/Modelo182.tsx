import { useMemo, useState } from 'react';
import { listarDonaciones, listarDonantes } from '../services/db';
import { exportarModelo182Csv, exportarModelo182Json, generarModelo182 } from '../services/modelo182';
import { EJERCICIOS_DISPONIBLES } from '../services/parametros-fiscales';

const CAMPO =
  'min-h-11 w-full rounded border-2 border-slate-700 bg-white px-3 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 sm:w-auto';
const BOTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded bg-blue-900 px-4 font-medium text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';

const euros = (n: number): string =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
const pct = (f: number): string =>
  `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(f * 100)} %`;

function descargar(contenido: string, tipo: string, nombre: string): void {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function Modelo182() {
  const donantes = useMemo(() => listarDonantes(), []);
  const donaciones = useMemo(() => listarDonaciones(), []);
  const [ejercicio, setEjercicio] = useState(EJERCICIOS_DISPONIBLES[EJERCICIOS_DISPONIBLES.length - 1]);
  const [errorDescarga, setErrorDescarga] = useState('');
  const [mensaje, setMensaje] = useState('');

  const resultado = useMemo(
    () => generarModelo182(donaciones, donantes, ejercicio),
    [donaciones, donantes, ejercicio],
  );

  const exportar = (formato: 'csv' | 'json') => {
    if (!resultado.ok) return;
    setErrorDescarga('');
    setMensaje('');
    try {
      const { registros, total } = resultado.valor;
      if (formato === 'csv') {
        descargar(exportarModelo182Csv(registros), 'text/csv;charset=utf-8', `modelo182-${ejercicio}.csv`);
      } else {
        descargar(
          exportarModelo182Json(ejercicio, registros, total),
          'application/json;charset=utf-8',
          `modelo182-${ejercicio}.json`,
        );
      }
      setMensaje(`Se ha descargado el archivo modelo182-${ejercicio}.${formato}.`);
    } catch {
      setErrorDescarga('No se pudo generar la descarga. Inténtelo de nuevo.');
    }
  };

  const registros = resultado.ok ? resultado.valor.registros : [];
  const total = resultado.ok ? resultado.valor.total : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Modelo 182</h1>

      <div role="note" className="rounded border-2 border-amber-800 bg-amber-50 p-4 text-amber-950">
        <p className="font-semibold">Borrador orientativo</p>
        <p>
          Este borrador es orientativo y no sustituye la presentación oficial del Modelo 182. Los datos son
          sintéticos.
        </p>
      </div>

      <div role="note" className="rounded border-2 border-slate-700 bg-slate-50 p-4">
        <p className="font-semibold">Datos fiscales completos</p>
        <p>
          Esta vista muestra el NIF completo de cada donante. Es solo para el prototipo y los datos son sintéticos.
        </p>
      </div>

      <div>
        <label htmlFor="m182-ejercicio" className="mb-1 block font-medium">Ejercicio</label>
        <select
          id="m182-ejercicio"
          className={CAMPO}
          value={ejercicio}
          onChange={(e) => {
            setEjercicio(Number(e.target.value));
            setMensaje('');
            setErrorDescarga('');
          }}
        >
          {EJERCICIOS_DISPONIBLES.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
      </div>

      {!resultado.ok && (
        <p role="alert" className="rounded border-2 border-red-800 bg-red-50 p-3 text-red-900">
          {resultado.error}
        </p>
      )}
      {errorDescarga && (
        <p role="alert" className="rounded border-2 border-red-800 bg-red-50 p-3 text-red-900">
          {errorDescarga}
        </p>
      )}

      {resultado.ok && registros.length === 0 && (
        <p role="status">No hay donaciones registradas en el ejercicio {ejercicio}.</p>
      )}

      {resultado.ok && registros.length > 0 && (
        <>
          <p role="status">
            {registros.length} {registros.length === 1 ? 'registro' : 'registros'} en el ejercicio {ejercicio}.
            Total: {euros(total)}.
          </p>

          <table className="hidden w-full border-collapse text-left sm:table">
            <caption className="mb-2 text-left font-semibold">Registros del Modelo 182, ejercicio {ejercicio}</caption>
            <thead>
              <tr className="border-b-2 border-slate-700">
                <th scope="col" className="p-2">NIF</th>
                <th scope="col" className="p-2">Nombre o razón social</th>
                <th scope="col" className="p-2">Naturaleza</th>
                <th scope="col" className="p-2">Clave</th>
                <th scope="col" className="p-2 text-right">Importe</th>
                <th scope="col" className="p-2 text-right">% deducción</th>
                <th scope="col" className="p-2">Recurrencia</th>
              </tr>
            </thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.nif} className="border-b border-slate-300">
                  <td className="p-2">{r.nif}</td>
                  <td className="p-2">{r.nombre}</td>
                  <td className="p-2">{r.naturaleza}</td>
                  <td className="p-2">{r.claveDonativo}</td>
                  <td className="p-2 text-right">{euros(r.importe)}</td>
                  <td className="p-2 text-right">{pct(r.porcentajeDeduccion)}</td>
                  <td className="p-2">{r.recurrente ? 'Sí' : 'No'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-700 font-semibold">
                <th scope="row" colSpan={4} className="p-2 text-left">Total del ejercicio {ejercicio}</th>
                <td className="p-2 text-right">{euros(total)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>

          <ul className="space-y-3 sm:hidden" aria-label={`Registros del Modelo 182, ejercicio ${ejercicio}`}>
            {registros.map((r) => (
              <li key={r.nif} className="rounded border-2 border-slate-400 p-3">
                <p className="break-words font-semibold">{r.nombre}</p>
                <dl className="mt-1">
                  <div className="flex justify-between gap-2"><dt>NIF</dt><dd className="break-all">{r.nif}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Naturaleza</dt><dd>{r.naturaleza}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Clave</dt><dd>{r.claveDonativo}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Importe</dt><dd>{euros(r.importe)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>% deducción</dt><dd>{pct(r.porcentajeDeduccion)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Recurrencia</dt><dd>{r.recurrente ? 'Sí' : 'No'}</dd></div>
                </dl>
              </li>
            ))}
            <li className="rounded border-2 border-slate-700 p-3 font-semibold">
              Total del ejercicio {ejercicio}: {euros(total)}
            </li>
          </ul>

          <div className="flex flex-wrap gap-3">
            <button type="button" className={BOTON} onClick={() => exportar('csv')}>Descargar CSV</button>
            <button type="button" className={BOTON} onClick={() => exportar('json')}>Descargar JSON</button>
          </div>
          {mensaje && <p role="status">{mensaje}</p>}
        </>
      )}
    </div>
  );
}
