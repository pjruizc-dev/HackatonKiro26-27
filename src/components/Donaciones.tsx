import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  crearDonacion,
  listarCertificados,
  listarDonaciones,
  listarDonantes,
  obtenerEntidad,
} from '../services/db';
import { enmascararNif } from '../services/enmascarar';
import { validarFechaIso, validarImporte, validarTextoObligatorio } from '../services/validadores';
import type { Donacion, Donante } from '../types';

type Campo = 'donante' | 'fecha' | 'importe' | 'formaPago' | 'destino';
type Errores = Partial<Record<Campo | 'general', string>>;

const CLASE_CAMPO =
  'block min-h-11 w-full rounded border-2 border-gray-700 bg-white px-3 py-2 text-base text-gray-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 aria-[invalid=true]:border-red-800';
const CLASE_ERROR = 'mt-1 text-red-900 font-medium';

const FORMAS_PAGO = ['Transferencia', 'Domiciliación', 'Tarjeta', 'Efectivo', 'Otro'] as const;

const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const formatoFecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' });

export const formatearEuros = (centimos: number): string => formatoEuros.format(centimos / 100);

function formatearFecha(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : formatoFecha.format(d);
}

function hoyIso(): string {
  const h = new Date();
  return `${String(h.getFullYear()).padStart(4, '0')}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
}

/** Convierte "1.234,56", "12,5" o "12.50" a número; NaN si no es un número. */
function parsearImporte(texto: string): number {
  let t = texto.trim().replace(/\s|€/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

export interface DonacionesProps {
  /** Contenido extra por donación (p. ej. el botón "Emitir certificado" de la tarea 6.6). */
  acciones?: (d: Donacion) => ReactNode;
  /** Al cambiar, el listado se vuelve a leer de la base de datos. */
  refrescar?: number;
}

export function Donaciones({ acciones, refrescar = 0 }: DonacionesProps) {
  const [version, setVersion] = useState(0);
  const [donanteSel, setDonanteSel] = useState('');
  const [fecha, setFecha] = useState(hoyIso);
  const [importe, setImporte] = useState('');
  const [formaPago, setFormaPago] = useState<string>(FORMAS_PAGO[0]);
  const [destino, setDestino] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [guardada, setGuardada] = useState<string | null>(null);
  const [filtroEjercicio, setFiltroEjercicio] = useState('');
  const [filtroDonante, setFiltroDonante] = useState('');

  const claveLectura = `${version}-${refrescar}`;
  const datos = useMemo(() => {
    void claveLectura;
    const donantes = listarDonantes();
    const todas = listarDonaciones();
    const ejercicios = [...new Set(todas.map((d) => Number(d.fecha.slice(0, 4))))].sort((a, b) => b - a);
    const certificados = new Map(listarCertificados().map((c) => [c.donacionId, c.numero]));
    return { donantes, todas, ejercicios, certificados };
  }, [claveLectura]);

  const porId = useMemo(() => new Map<number, Donante>(datos.donantes.map((d) => [d.id, d])), [datos]);

  const filtradas = useMemo(() => {
    void claveLectura;
    return listarDonaciones({
      ejercicio: filtroEjercicio ? Number(filtroEjercicio) : undefined,
      donanteId: filtroDonante ? Number(filtroDonante) : undefined,
    });
  }, [claveLectura, filtroEjercicio, filtroDonante]);

  const propsCampo = (c: Campo) => ({
    'aria-invalid': errores[c] ? (true as const) : undefined,
    'aria-describedby': errores[c] ? `error-donacion-${c}` : undefined,
  });

  const alEnviar = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setGuardada(null);
    const nuevos: Errores = {};
    const donanteId = Number(donanteSel);
    if (!donanteSel || !porId.has(donanteId)) nuevos.donante = 'Selecciona un donante.';
    const rFecha = validarFechaIso(fecha, new Date());
    if (!rFecha.ok) nuevos.fecha = rFecha.error;
    const rImporte = validarImporte(parsearImporte(importe));
    if (!rImporte.ok) nuevos.importe = rImporte.error;
    if (!FORMAS_PAGO.includes(formaPago as (typeof FORMAS_PAGO)[number])) {
      nuevos.formaPago = 'Selecciona una forma de pago.';
    }
    const rDestino = validarTextoObligatorio(destino, 'destino o finalidad');
    if (!rDestino.ok) nuevos.destino = rDestino.error;
    if (Object.keys(nuevos).length > 0 || !rImporte.ok) {
      setErrores(nuevos);
      return;
    }
    const r = crearDonacion({
      donanteId,
      entidadId: obtenerEntidad().id,
      fecha,
      importeCentimos: Math.round(rImporte.valor * 100),
      formaPago,
      destino,
    });
    if (!r.ok) {
      setErrores({ general: r.error });
      return;
    }
    setErrores({});
    setImporte('');
    setDestino('');
    setGuardada(`${formatearEuros(r.valor.importeCentimos)} de ${porId.get(donanteId)?.nombre ?? 'donante'}`);
    setVersion((n) => n + 1);
  };

  const textoCert = (d: Donacion): string => {
    const n = datos.certificados.get(d.id);
    return n === undefined ? 'Sin certificado' : `Certificado nº ${n}`;
  };
  const donanteTexto = (d: Donacion): string => {
    const don = porId.get(d.donanteId);
    return don ? `${don.nombre} (${enmascararNif(don.nif)})` : 'Donante desconocido';
  };

  return (
    <section aria-labelledby="titulo-donaciones" className="space-y-8">
      <h1 id="titulo-donaciones" className="text-2xl font-bold">
        Donaciones
      </h1>

      {datos.donantes.length === 0 ? (
        <p role="status" className="rounded border-2 border-gray-700 bg-gray-50 p-4">
          Todavía no hay donantes. Primero hay que crear un donante en la sección Donantes para
          poder registrar una donación.
        </p>
      ) : (
        <form onSubmit={alEnviar} noValidate className="max-w-prose space-y-5">
          <h2 className="text-xl font-bold">Registrar donación</h2>

          <div>
            <label htmlFor="donacion-donante" className="mb-1 block font-medium">
              Donante
            </label>
            <select
              id="donacion-donante"
              value={donanteSel}
              onChange={(e) => setDonanteSel(e.target.value)}
              className={CLASE_CAMPO}
              {...propsCampo('donante')}
            >
              <option value="">Selecciona un donante</option>
              {datos.donantes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre} ({enmascararNif(d.nif)})
                </option>
              ))}
            </select>
            {errores.donante && (
              <p id="error-donacion-donante" role="alert" className={CLASE_ERROR}>
                {errores.donante}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="donacion-fecha" className="mb-1 block font-medium">
              Fecha
            </label>
            <input
              id="donacion-fecha"
              type="date"
              max={hoyIso()}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className={CLASE_CAMPO}
              {...propsCampo('fecha')}
            />
            {errores.fecha && (
              <p id="error-donacion-fecha" role="alert" className={CLASE_ERROR}>
                {errores.fecha}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="donacion-importe" className="mb-1 block font-medium">
              Importe en euros
            </label>
            <input
              id="donacion-importe"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={importe}
              onChange={(e) => setImporte(e.target.value)}
              className={CLASE_CAMPO}
              {...propsCampo('importe')}
            />
            {errores.importe && (
              <p id="error-donacion-importe" role="alert" className={CLASE_ERROR}>
                {errores.importe}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="donacion-forma-pago" className="mb-1 block font-medium">
              Forma de pago
            </label>
            <select
              id="donacion-forma-pago"
              value={formaPago}
              onChange={(e) => setFormaPago(e.target.value)}
              className={CLASE_CAMPO}
              {...propsCampo('formaPago')}
            >
              {FORMAS_PAGO.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            {errores.formaPago && (
              <p id="error-donacion-formaPago" role="alert" className={CLASE_ERROR}>
                {errores.formaPago}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="donacion-destino" className="mb-1 block font-medium">
              Destino o finalidad
            </label>
            <input
              id="donacion-destino"
              type="text"
              autoComplete="off"
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              className={CLASE_CAMPO}
              {...propsCampo('destino')}
            />
            {errores.destino && (
              <p id="error-donacion-destino" role="alert" className={CLASE_ERROR}>
                {errores.destino}
              </p>
            )}
          </div>

          {errores.general && (
            <p role="alert" className="rounded border-2 border-red-800 bg-red-50 p-4 text-red-900">
              {errores.general}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-11 min-w-11 items-center rounded bg-blue-900 px-4 font-medium text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
          >
            Guardar donación
          </button>

          <div role="status">
            {guardada && (
              <p className="flex items-center gap-2 font-medium text-green-900">
                <CheckCircle2 aria-hidden="true" className="size-6 shrink-0" />
                Donación de {guardada} guardada.
              </p>
            )}
          </div>
        </form>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Listado de donaciones</h2>
        <div className="grid max-w-prose gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="filtro-ejercicio" className="mb-1 block font-medium">
              Ejercicio
            </label>
            <select
              id="filtro-ejercicio"
              value={filtroEjercicio}
              onChange={(e) => setFiltroEjercicio(e.target.value)}
              className={CLASE_CAMPO}
            >
              <option value="">Todos</option>
              {datos.ejercicios.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-donante" className="mb-1 block font-medium">
              Donante
            </label>
            <select
              id="filtro-donante"
              value={filtroDonante}
              onChange={(e) => setFiltroDonante(e.target.value)}
              className={CLASE_CAMPO}
            >
              <option value="">Todos</option>
              {datos.donantes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre} ({enmascararNif(d.nif)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtradas.length === 0 ? (
          <p role="status">No hay donaciones que mostrar.</p>
        ) : (
          <>
            <table className="hidden w-full border-collapse text-left md:table">
              <caption className="sr-only">Donaciones registradas</caption>
              <thead>
                <tr className="border-b-2 border-gray-700">
                  <th scope="col" className="p-2">Donante</th>
                  <th scope="col" className="p-2">Fecha</th>
                  <th scope="col" className="p-2 text-right">Importe</th>
                  <th scope="col" className="p-2">Forma de pago</th>
                  <th scope="col" className="p-2">Destino</th>
                  <th scope="col" className="p-2">Certificado</th>
                  {acciones && <th scope="col" className="p-2">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {filtradas.map((d) => (
                  <tr key={d.id} className="border-b border-gray-400 align-top">
                    <td className="break-words p-2">{donanteTexto(d)}</td>
                    <td className="p-2">{formatearFecha(d.fecha)}</td>
                    <td className="p-2 text-right">{formatearEuros(d.importeCentimos)}</td>
                    <td className="p-2">{d.formaPago}</td>
                    <td className="break-words p-2">{d.destino}</td>
                    <td className="p-2">{textoCert(d)}</td>
                    {acciones && <td className="p-2">{acciones(d)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="space-y-3 md:hidden">
              {filtradas.map((d) => (
                <li key={d.id} className="rounded border-2 border-gray-700 p-3">
                  <dl className="space-y-1">
                    {(
                      [
                        ['Donante', donanteTexto(d)],
                        ['Fecha', formatearFecha(d.fecha)],
                        ['Importe', formatearEuros(d.importeCentimos)],
                        ['Forma de pago', d.formaPago],
                        ['Destino', d.destino],
                        ['Certificado', textoCert(d)],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-sm font-medium text-gray-700">{k}</dt>
                        <dd className="break-words">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {acciones && <div className="mt-2">{acciones(d)}</div>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
