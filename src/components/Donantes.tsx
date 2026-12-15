import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { borrarDonante, crearDonante, obtenerEntidad } from '../services/db';
import { AccionesDonante, DialogoBorrarDonante } from './DerechosDonante';
import { validarNif, validarTextoObligatorio } from '../services/validadores';
import type { Donante, TipoDonante } from '../types';
import { ListadoDonantes } from './ListadoDonantes';

type Campo = 'tipo' | 'nombre' | 'nif' | 'domicilio' | 'consentimiento';
type Errores = Partial<Record<Campo | 'general', string>>;

const CLASE_CAMPO =
  'block min-h-11 w-full rounded border-2 border-gray-700 bg-white px-3 py-2 text-base text-gray-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900 aria-[invalid=true]:border-red-800';
const CLASE_ERROR = 'mt-1 text-red-900 font-medium';

interface FormularioDonanteProps {
  /** Se llama tras crear un donante (p. ej. para refrescar el listado). */
  onCreado?: (donante: Donante) => void;
}

/** Capa informativa básica RGPD (texto orientativo del prototipo, lectura fácil). */
function CapaInformativaRgpd({ responsable }: { responsable: string }) {
  return (
    <aside
      aria-labelledby="rgpd-titulo"
      className="rounded border-2 border-gray-700 bg-gray-50 p-4 text-gray-900"
    >
      <h3 id="rgpd-titulo" className="mb-2 text-lg font-bold">
        Información sobre tus datos
      </h3>
      <dl className="space-y-2">
        <div>
          <dt className="font-medium">Quién usa tus datos</dt>
          <dd>{responsable || 'La entidad cuya ficha está registrada en esta aplicación.'}</dd>
        </div>
        <div>
          <dt className="font-medium">Para qué</dt>
          <dd>Para emitir certificados fiscales de donación (artículo 24 de la Ley 49/2002).</dd>
        </div>
        <div>
          <dt className="font-medium">Por qué podemos usarlos</dt>
          <dd>Porque tú das tu consentimiento.</dd>
        </div>
        <div>
          <dt className="font-medium">Tus derechos</dt>
          <dd>
            Puedes pedir acceso, rectificación, supresión, limitación, oposición y portabilidad de
            tus datos (derechos ARSULIPO).
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-sm">Texto orientativo del prototipo, versión v1.0.</p>
    </aside>
  );
}

export function FormularioDonante({ onCreado }: FormularioDonanteProps) {
  const [entidad] = useState(obtenerEntidad);
  const [tipo, setTipo] = useState<TipoDonante>('FISICA');
  const [nombre, setNombre] = useState('');
  const [nif, setNif] = useState('');
  const [domicilio, setDomicilio] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [creado, setCreado] = useState<string | null>(null);

  const reiniciar = () => {
    setTipo('FISICA');
    setNombre('');
    setNif('');
    setDomicilio('');
    setConsentimiento(false);
    setErrores({});
  };

  const alEnviar = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setCreado(null);
    const nuevos: Errores = {};
    const rNom = validarTextoObligatorio(
      nombre,
      tipo === 'JURIDICA' ? 'razón social' : 'nombre',
    );
    if (!rNom.ok) nuevos.nombre = rNom.error;
    const rNif = validarNif(nif);
    if (!rNif.ok) nuevos.nif = rNif.error;
    const rDom = validarTextoObligatorio(domicilio, 'domicilio fiscal');
    if (!rDom.ok) nuevos.domicilio = rDom.error;
    if (!consentimiento) {
      nuevos.consentimiento =
        'Debes marcar el consentimiento para poder guardar los datos del donante.';
    }
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }
    const r = crearDonante({ tipo, nombre, nif, domicilio }, consentimiento);
    if (!r.ok) {
      if (/NIF/.test(r.error)) setErrores({ nif: r.error });
      else setErrores({ general: r.error });
      return;
    }
    reiniciar();
    setCreado(r.valor.nombre);
    onCreado?.(r.valor);
  };

  const propsCampo = (c: Campo) => ({
    'aria-invalid': errores[c] ? (true as const) : undefined,
    'aria-describedby': errores[c] ? `error-donante-${c}` : undefined,
  });

  const etiquetaNombre = tipo === 'JURIDICA' ? 'Razón social' : 'Nombre y apellidos';

  return (
    <form onSubmit={alEnviar} noValidate className="max-w-prose space-y-5">
      <h2 className="text-xl font-bold">Alta de donante</h2>

      <fieldset>
        <legend className="mb-1 font-medium">Tipo de persona</legend>
        <div className="flex flex-col gap-1 sm:flex-row sm:gap-6">
          {(
            [
              ['FISICA', 'Persona física'],
              ['JURIDICA', 'Persona jurídica'],
            ] as const
          ).map(([valor, texto]) => (
            <div key={valor} className="flex min-h-11 items-center gap-3">
              <input
                id={`donante-tipo-${valor}`}
                type="radio"
                name="donante-tipo"
                value={valor}
                checked={tipo === valor}
                onChange={() => setTipo(valor)}
                className="size-6 shrink-0 accent-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
              />
              <label htmlFor={`donante-tipo-${valor}`}>{texto}</label>
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="donante-nombre" className="mb-1 block font-medium">
          {etiquetaNombre}
        </label>
        <input
          id="donante-nombre"
          type="text"
          autoComplete="off"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className={CLASE_CAMPO}
          {...propsCampo('nombre')}
        />
        {errores.nombre && (
          <p id="error-donante-nombre" role="alert" className={CLASE_ERROR}>
            {errores.nombre}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="donante-nif" className="mb-1 block font-medium">
          NIF/CIF
        </label>
        <input
          id="donante-nif"
          type="text"
          autoComplete="off"
          value={nif}
          onChange={(e) => setNif(e.target.value)}
          className={CLASE_CAMPO}
          {...propsCampo('nif')}
        />
        {errores.nif && (
          <p id="error-donante-nif" role="alert" className={CLASE_ERROR}>
            {errores.nif}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="donante-domicilio" className="mb-1 block font-medium">
          Domicilio fiscal
        </label>
        <input
          id="donante-domicilio"
          type="text"
          autoComplete="off"
          value={domicilio}
          onChange={(e) => setDomicilio(e.target.value)}
          className={CLASE_CAMPO}
          {...propsCampo('domicilio')}
        />
        {errores.domicilio && (
          <p id="error-donante-domicilio" role="alert" className={CLASE_ERROR}>
            {errores.domicilio}
          </p>
        )}
      </div>

      <CapaInformativaRgpd responsable={entidad.denominacion} />

      <div>
        <div className="flex min-h-11 items-center gap-3">
          <input
            id="donante-consentimiento"
            type="checkbox"
            checked={consentimiento}
            onChange={(e) => setConsentimiento(e.target.checked)}
            className="size-6 shrink-0 accent-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
            {...propsCampo('consentimiento')}
          />
          <label htmlFor="donante-consentimiento" className="font-medium">
            El donante consiente el tratamiento de sus datos para emitir certificados fiscales
          </label>
        </div>
        {errores.consentimiento && (
          <p id="error-donante-consentimiento" role="alert" className={CLASE_ERROR}>
            {errores.consentimiento}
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
        Guardar donante
      </button>

      <div role="status">
        {creado && (
          <p className="flex items-center gap-2 font-medium text-green-900">
            <CheckCircle2 aria-hidden="true" className="size-6 shrink-0" />
            Donante «{creado}» guardado.
          </p>
        )}
      </div>
    </form>
  );
}

/** Vista Donantes: formulario de alta y, debajo, el hueco del listado (tarea 4.2). */
export function Donantes() {
  // Se incrementa en cada alta o borrado para que el listado se vuelva a leer de la BD.
  const [refresco, setRefresco] = useState(0);
  const [pendiente, setPendiente] = useState<Donante | null>(null);
  const [mensaje, setMensaje] = useState('');
  const origenRef = useRef<HTMLButtonElement | null>(null);

  const cancelar = () => {
    setPendiente(null);
    origenRef.current?.focus();
  };

  const confirmar = () => {
    if (!pendiente) return;
    const nombre = pendiente.nombre;
    try {
      borrarDonante(pendiente.id);
      setMensaje(`Donante «${nombre}» borrado, junto con sus donaciones y certificados.`);
      setRefresco((n) => n + 1);
    } catch {
      setMensaje(`No se ha podido borrar al donante «${nombre}».`);
    }
    setPendiente(null);
  };

  return (
    <section aria-labelledby="titulo-donantes" className="space-y-8">
      <h1 id="titulo-donantes" className="text-2xl font-bold">
        Donantes
      </h1>
      <FormularioDonante onCreado={() => setRefresco((n) => n + 1)} />
      <div role="status" className="font-medium">
        {mensaje}
      </div>
      <ListadoDonantes
        refrescar={refresco}
        acciones={(d) => (
          <AccionesDonante
            donante={d}
            onPedirBorrado={(don, origen) => {
              origenRef.current = origen;
              setMensaje('');
              setPendiente(don);
            }}
            onError={setMensaje}
          />
        )}
      />
      {pendiente && (
        <DialogoBorrarDonante donante={pendiente} onCancelar={cancelar} onConfirmar={confirmar} />
      )}
    </section>
  );
}
