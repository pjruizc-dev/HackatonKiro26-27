import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { guardarEntidad, obtenerEntidad } from '../services/db';
import { validarNif, validarTextoObligatorio } from '../services/validadores';

type Campo = 'denominacion' | 'nif' | 'domicilio';
type Errores = Partial<Record<Campo | 'general', string>>;

const CLASE_CAMPO =
  'block min-h-11 w-full rounded border-2 border-gray-700 bg-white px-3 py-2 text-base text-gray-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 aria-[invalid=true]:border-red-800';
const CLASE_ERROR = 'mt-1 text-red-900 font-medium';

export function FichaEntidad() {
  const [inicial] = useState(obtenerEntidad);
  const [denominacion, setDenominacion] = useState(inicial.denominacion);
  const [nif, setNif] = useState(inicial.nif);
  const [domicilio, setDomicilio] = useState(inicial.domicilio);
  const [acogida, setAcogida] = useState(inicial.acogidaLey49);
  const [errores, setErrores] = useState<Errores>({});
  const [guardado, setGuardado] = useState(false);

  const alCambiar = (fn: () => void) => {
    fn();
    setGuardado(false);
  };

  const alEnviar = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setGuardado(false);
    const nuevos: Errores = {};
    const rDen = validarTextoObligatorio(denominacion, 'denominación');
    if (!rDen.ok) nuevos.denominacion = rDen.error;
    const rNif = validarNif(nif);
    if (!rNif.ok) nuevos.nif = rNif.error;
    const rDom = validarTextoObligatorio(domicilio, 'domicilio');
    if (!rDom.ok) nuevos.domicilio = rDom.error;
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }
    const r = guardarEntidad({
      id: inicial.id,
      denominacion,
      nif,
      domicilio,
      acogidaLey49: acogida,
    });
    if (!r.ok) {
      setErrores({ general: r.error });
      return;
    }
    setErrores({});
    if (rNif.ok) setNif(rNif.valor);
    setDenominacion(denominacion.trim());
    setDomicilio(domicilio.trim());
    setGuardado(true);
  };

  const propsCampo = (c: Campo) => ({
    'aria-invalid': errores[c] ? (true as const) : undefined,
    'aria-describedby': errores[c] ? `error-${c}` : undefined,
  });

  return (
    <section aria-labelledby="titulo-entidad">
      <h1 id="titulo-entidad" className="mb-4 text-2xl font-bold">
        Entidad
      </h1>
      <form onSubmit={alEnviar} noValidate className="max-w-prose space-y-5">
        <div>
          <label htmlFor="entidad-denominacion" className="mb-1 block font-medium">
            Denominación
          </label>
          <input
            id="entidad-denominacion"
            type="text"
            autoComplete="organization"
            value={denominacion}
            onChange={(e) => alCambiar(() => setDenominacion(e.target.value))}
            className={CLASE_CAMPO}
            {...propsCampo('denominacion')}
          />
          {errores.denominacion && (
            <p id="error-denominacion" role="alert" className={CLASE_ERROR}>
              {errores.denominacion}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="entidad-nif" className="mb-1 block font-medium">
            NIF
          </label>
          <input
            id="entidad-nif"
            type="text"
            value={nif}
            onChange={(e) => alCambiar(() => setNif(e.target.value))}
            className={CLASE_CAMPO}
            {...propsCampo('nif')}
          />
          {errores.nif && (
            <p id="error-nif" role="alert" className={CLASE_ERROR}>
              {errores.nif}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="entidad-domicilio" className="mb-1 block font-medium">
            Domicilio
          </label>
          <input
            id="entidad-domicilio"
            type="text"
            autoComplete="street-address"
            value={domicilio}
            onChange={(e) => alCambiar(() => setDomicilio(e.target.value))}
            className={CLASE_CAMPO}
            {...propsCampo('domicilio')}
          />
          {errores.domicilio && (
            <p id="error-domicilio" role="alert" className={CLASE_ERROR}>
              {errores.domicilio}
            </p>
          )}
        </div>

        <div>
          <div className="flex min-h-11 items-center gap-3">
            <input
              id="entidad-ley49"
              type="checkbox"
              checked={acogida}
              onChange={(e) => alCambiar(() => setAcogida(e.target.checked))}
              className="size-6 shrink-0 accent-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
            />
            <label htmlFor="entidad-ley49" className="font-medium">
              Entidad acogida al régimen fiscal especial de la Ley 49/2002
            </label>
          </div>
          {!acogida && (
            <p
              className="mt-2 flex items-start gap-3 rounded border-2 border-amber-900 bg-amber-50 p-4 text-amber-950"
              id="aviso-ley49"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
              <span>
                <strong>Atención:</strong> sin esta marca no se podrán emitir certificados de
                donación.
              </span>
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
          Guardar
        </button>

        <div role="status">
          {guardado && (
            <p className="flex items-center gap-2 font-medium text-green-900">
              <CheckCircle2 aria-hidden="true" className="size-6 shrink-0" />
              Los datos de la entidad se han guardado.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
