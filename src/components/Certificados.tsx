import { useId, useMemo, useState, type FormEvent } from 'react';
import { Download, FileCheck2, Printer } from 'lucide-react';
import { Donaciones, formatearEuros } from './Donaciones';
import {
  emitirCertificado,
  reconstruirDatosCertificado,
  verificarCertificado,
} from '../services/certificado';
import { generarPdf, imprimirPdf } from '../services/certificado-pdf';
import {
  listarCertificados,
  listarDonaciones,
  listarDonantes,
  obtenerCertificadoDeDonacion,
  obtenerEntidad,
} from '../services/db';
import { enmascararNif } from '../services/enmascarar';
import type { Certificado, Donacion } from '../types';

const CLASE_BOTON =
  'inline-flex min-h-11 min-w-11 items-center gap-2 rounded border-2 border-blue-900 px-3 font-medium text-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';
const CLASE_BOTON_PRIMARIO =
  'inline-flex min-h-11 min-w-11 items-center gap-2 rounded bg-blue-900 px-4 font-medium text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';
const CLASE_CAMPO =
  'block min-h-11 w-full rounded border-2 border-gray-700 bg-white px-3 py-2 text-base text-gray-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 aria-[invalid=true]:border-red-800';

const formatoFecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' });
function formatearFecha(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : formatoFecha.format(d);
}

/** Regenera el PDF desde la base de datos. */
function regenerar(c: Certificado): { ok: true; pdf: Blob } | { ok: false; error: string } {
  const datos = reconstruirDatosCertificado(c);
  if (!datos.ok) return { ok: false, error: datos.error };
  try {
    return { ok: true, pdf: generarPdf(c, datos.valor) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'No se pudo generar el PDF.' };
  }
}

function descargar(pdf: Blob, numero: number): void {
  const url = URL.createObjectURL(pdf);
  const a = document.createElement('a');
  a.href = url;
  a.download = `certificado-${numero}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Botones "Descargar PDF" e "Imprimir" de un certificado ya emitido. */
function BotonesPdf({ certificado }: { certificado: Certificado }) {
  const idError = useId();
  const [error, setError] = useState<string | null>(null);

  const actuar = (accion: 'descargar' | 'imprimir') => {
    const r = regenerar(certificado);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    if (accion === 'descargar') descargar(r.pdf, certificado.numero);
    else imprimirPdf(r.pdf);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => actuar('descargar')}
          aria-describedby={error ? idError : undefined}
          className={CLASE_BOTON}
        >
          <Download aria-hidden="true" className="size-5" />
          Descargar PDF
          <span className="sr-only"> del certificado {certificado.numero}</span>
        </button>
        <button
          type="button"
          onClick={() => actuar('imprimir')}
          aria-describedby={error ? idError : undefined}
          className={CLASE_BOTON}
        >
          <Printer aria-hidden="true" className="size-5" />
          Imprimir
          <span className="sr-only"> el certificado {certificado.numero}</span>
        </button>
      </div>
      {error && (
        <p id={idError} role="alert" className="font-medium text-red-900">
          No se pudo preparar el PDF: {error}
        </p>
      )}
    </div>
  );
}

/** Acciones por donación: emitir certificado, o descargar/imprimir si ya existe. */
function AccionesDonacion({ donacion, onCambio }: { donacion: Donacion; onCambio: () => void }) {
  const idMsg = useId();
  const [emitiendo, setEmitiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [incumplidos, setIncumplidos] = useState<string[]>([]);
  const [emitido, setEmitido] = useState<number | null>(null);

  const existente = obtenerCertificadoDeDonacion(donacion.id);

  const emitir = async () => {
    setEmitiendo(true);
    setError(null);
    setIncumplidos([]);
    try {
      const r = await emitirCertificado(donacion.id);
      if (r.ok) {
        setEmitido(r.valor.numero);
        onCambio();
      } else {
        setError(r.error);
        setIncumplidos(r.incumplidos ?? []);
      }
    } finally {
      setEmitiendo(false);
    }
  };

  if (existente) {
    return (
      <div className="space-y-2">
        {emitido === existente.numero && (
          <p role="status" className="font-medium text-green-900">
            Certificado nº {existente.numero} emitido. Ya puedes descargarlo o imprimirlo.
          </p>
        )}
        <BotonesPdf certificado={existente} />
      </div>
    );
  }

  const entidadNoAcogida = !obtenerEntidad().acogidaLey49;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => void emitir()}
        disabled={emitiendo}
        aria-describedby={entidadNoAcogida ? `${idMsg}-aviso` : error ? `${idMsg}-error` : undefined}
        className={`${CLASE_BOTON_PRIMARIO} disabled:opacity-60`}
      >
        <FileCheck2 aria-hidden="true" className="size-5" />
        {emitiendo ? 'Emitiendo…' : 'Emitir certificado'}
        <span className="sr-only"> de la donación del {formatearFecha(donacion.fecha)}</span>
      </button>
      {entidadNoAcogida && (
        <p id={`${idMsg}-aviso`} className="text-sm text-gray-800">
          La entidad no está acogida a la Ley 49/2002. No se pueden emitir certificados.
        </p>
      )}
      {error && (
        <div id={`${idMsg}-error`} role="alert" className="rounded border-2 border-red-800 bg-red-50 p-3 text-red-900">
          {incumplidos.length > 0 ? (
            <>
              <p className="font-medium">No se puede emitir el certificado. Falta lo siguiente:</p>
              <ul className="ml-5 list-disc">
                {incumplidos.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="font-medium">{error}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Vista "Donaciones" con acciones de certificado. */
export function VistaDonaciones() {
  const [refrescar, setRefrescar] = useState(0);
  return (
    <Donaciones
      refrescar={refrescar}
      acciones={(d) => <AccionesDonacion key={d.id} donacion={d} onCambio={() => setRefrescar((n) => n + 1)} />}
    />
  );
}

/** Vista "Certificados": listado y verificación. */
export function Certificados() {
  const idAviso = useId();
  const [numero, setNumero] = useState('');
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState<{ tipo: 'ok' | 'no' | 'error'; texto: string } | null>(null);
  const [errorCampo, setErrorCampo] = useState<string | null>(null);

  const filas = useMemo(() => {
    const donaciones = new Map(listarDonaciones().map((d) => [d.id, d]));
    const donantes = new Map(listarDonantes().map((d) => [d.id, d]));
    return listarCertificados().map((c) => {
      const don = donaciones.get(c.donacionId);
      const dte = don ? donantes.get(don.donanteId) : undefined;
      return {
        certificado: c,
        donante: dte ? `${dte.nombre} (${enmascararNif(dte.nif)})` : 'Donante desconocido',
        importe: don ? formatearEuros(don.importeCentimos) : '—',
      };
    });
  }, []);

  const verificar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setResultado(null);
    const n = Number(numero.trim());
    if (!Number.isInteger(n) || n <= 0) {
      setErrorCampo('Escribe el número del certificado, por ejemplo 1.');
      return;
    }
    if (codigo.trim() === '') {
      setErrorCampo('Escribe el código de integridad.');
      return;
    }
    setErrorCampo(null);
    const r = await verificarCertificado(n, codigo);
    if (!r.ok) setResultado({ tipo: 'error', texto: r.error });
    else if (r.valor) setResultado({ tipo: 'ok', texto: `El código coincide con el certificado nº ${n}.` });
    else setResultado({ tipo: 'no', texto: `El código no coincide con el certificado nº ${n}.` });
  };

  return (
    <section aria-labelledby="titulo-certificados" className="space-y-8">
      <h1 id="titulo-certificados" className="text-2xl font-bold">
        Certificados
      </h1>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Certificados emitidos</h2>
        {filas.length === 0 ? (
          <p role="status">Todavía no se ha emitido ningún certificado.</p>
        ) : (
          <>
            <table className="hidden w-full border-collapse text-left md:table">
              <caption className="sr-only">Certificados emitidos</caption>
              <thead>
                <tr className="border-b-2 border-gray-700">
                  <th scope="col" className="p-2">Número</th>
                  <th scope="col" className="p-2">Fecha de emisión</th>
                  <th scope="col" className="p-2">Donante</th>
                  <th scope="col" className="p-2 text-right">Importe</th>
                  <th scope="col" className="p-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.certificado.numero} className="border-b border-gray-400 align-top">
                    <td className="p-2">{f.certificado.numero}</td>
                    <td className="p-2">{formatearFecha(f.certificado.fechaEmision)}</td>
                    <td className="break-words p-2">{f.donante}</td>
                    <td className="p-2 text-right">{f.importe}</td>
                    <td className="p-2">
                      <BotonesPdf certificado={f.certificado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="space-y-3 md:hidden">
              {filas.map((f) => (
                <li key={f.certificado.numero} className="rounded border-2 border-gray-700 p-3">
                  <dl className="space-y-1">
                    {(
                      [
                        ['Número', String(f.certificado.numero)],
                        ['Fecha de emisión', formatearFecha(f.certificado.fechaEmision)],
                        ['Donante', f.donante],
                        ['Importe', f.importe],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-sm font-medium text-gray-700">{k}</dt>
                        <dd className="break-words">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-2">
                    <BotonesPdf certificado={f.certificado} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="max-w-prose text-sm text-gray-800">
          Aviso: el código se calcula con los datos actuales de la entidad y del donante. Si cambias
          esos datos, el código ya no coincidirá.
        </p>
      </div>

      <form onSubmit={(e) => void verificar(e)} noValidate className="max-w-prose space-y-5">
        <h2 className="text-xl font-bold">Verificar un certificado</h2>
        <p id={idAviso} className="text-gray-800">
          Escribe el número y el código que aparece en el PDF.
        </p>
        <div>
          <label htmlFor="verif-numero" className="mb-1 block font-medium">
            Número de certificado
          </label>
          <input
            id="verif-numero"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            aria-describedby={errorCampo ? 'verif-error' : idAviso}
            aria-invalid={errorCampo ? true : undefined}
            className={CLASE_CAMPO}
          />
        </div>
        <div>
          <label htmlFor="verif-codigo" className="mb-1 block font-medium">
            Código de integridad
          </label>
          <input
            id="verif-codigo"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            aria-describedby={errorCampo ? 'verif-error' : idAviso}
            aria-invalid={errorCampo ? true : undefined}
            className={`${CLASE_CAMPO} font-mono`}
          />
        </div>
        {errorCampo && (
          <p id="verif-error" role="alert" className="font-medium text-red-900">
            {errorCampo}
          </p>
        )}
        <button type="submit" className={CLASE_BOTON_PRIMARIO}>
          Verificar
        </button>
        <div role="status">
          {resultado && resultado.tipo === 'ok' && (
            <p className="font-medium text-green-900">{resultado.texto}</p>
          )}
        </div>
        {resultado && resultado.tipo !== 'ok' && (
          <p role="alert" className="rounded border-2 border-red-800 bg-red-50 p-3 font-medium text-red-900">
            {resultado.texto}
          </p>
        )}
      </form>
    </section>
  );
}
