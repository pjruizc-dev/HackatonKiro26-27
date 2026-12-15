import { useMemo, useState } from 'react';
import { listarDonaciones, listarDonantes } from '../services/db';
import { enmascararNif } from '../services/enmascarar';
import { calcularDeduccion, calcularFiscalDonante, importesAnualesDonante } from '../services/fiscal';
import { EJERCICIOS_DISPONIBLES, obtenerParametros } from '../services/parametros-fiscales';
import { validarImporte } from '../services/validadores';
import type { Tramo } from '../types/fiscal';
import type { TipoDonante } from '../types/donante';

const CAMPO =
  'min-h-11 w-full rounded border-2 border-slate-700 bg-white px-3 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';
const ETIQUETA = 'mb-1 block font-medium';

const euros = (n: number): string =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
const pct = (f: number): string =>
  `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(f * 100)} %`;

const nombreImpuesto = (t: TipoDonante): string =>
  t === 'FISICA' ? 'IRPF (Impuesto sobre la Renta de las Personas Físicas)' : 'Impuesto sobre Sociedades';

function Desglose({ desglose, deduccion, importe }: { desglose: Tramo[]; deduccion: number; importe: number }) {
  if (desglose.length === 0) {
    return <p>No hay importe donado en este ejercicio, por lo que no hay deducción.</p>;
  }
  return (
    <div>
      <table className="hidden w-full border-collapse text-left sm:table">
        <caption className="mb-2 text-left font-semibold">Desglose de la deducción</caption>
        <thead>
          <tr className="border-b-2 border-slate-700">
            <th scope="col" className="p-2">Tramo</th>
            <th scope="col" className="p-2 text-right">Importe</th>
            <th scope="col" className="p-2 text-right">Porcentaje</th>
            <th scope="col" className="p-2 text-right">Deducción</th>
          </tr>
        </thead>
        <tbody>
          {desglose.map((t) => (
            <tr key={t.descripcion} className="border-b border-slate-300">
              <th scope="row" className="p-2 font-normal">{t.descripcion}</th>
              <td className="p-2 text-right">{euros(t.importe)}</td>
              <td className="p-2 text-right">{pct(t.porcentaje)}</td>
              <td className="p-2 text-right">{euros(t.deduccion)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="space-y-3 sm:hidden" aria-label="Desglose de la deducción">
        {desglose.map((t) => (
          <li key={t.descripcion} className="rounded border-2 border-slate-400 p-3">
            <p className="font-semibold">{t.descripcion}</p>
            <dl className="mt-1">
              <div className="flex justify-between gap-2"><dt>Importe</dt><dd>{euros(t.importe)}</dd></div>
              <div className="flex justify-between gap-2"><dt>Porcentaje</dt><dd>{pct(t.porcentaje)}</dd></div>
              <div className="flex justify-between gap-2"><dt>Deducción</dt><dd>{euros(t.deduccion)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-lg font-semibold">Total de deducción: {euros(deduccion)}</p>
      <p>Porcentaje efectivo: {pct(importe > 0 ? deduccion / importe : 0)} del importe donado.</p>
    </div>
  );
}

function SelectorEjercicio({ id, valor, onChange }: { id: string; valor: number; onChange: (n: number) => void }) {
  return (
    <div>
      <label htmlFor={id} className={ETIQUETA}>Ejercicio</label>
      <select id={id} className={CAMPO} value={valor} onChange={(e) => onChange(Number(e.target.value))}>
        {EJERCICIOS_DISPONIBLES.map((e) => (
          <option key={e} value={e}>{e}</option>
        ))}
      </select>
    </div>
  );
}

function ErrorAlerta({ id, mensaje }: { id: string; mensaje: string }) {
  return (
    <p id={id} role="alert" className="rounded border-2 border-red-800 bg-red-50 p-3 text-red-900">
      {mensaje}
    </p>
  );
}

function ultimoEjercicio(importes: Record<number, number>): number {
  const con = EJERCICIOS_DISPONIBLES.filter((e) => (importes[e] ?? 0) > 0);
  return con.length > 0 ? con[con.length - 1] : EJERCICIOS_DISPONIBLES[EJERCICIOS_DISPONIBLES.length - 1];
}

export function CalculoFiscal() {
  const donantes = useMemo(() => listarDonantes(), []);
  const donaciones = useMemo(() => listarDonaciones(), []);

  const [donanteId, setDonanteId] = useState<number | null>(donantes[0]?.id ?? null);
  const [ejercicioElegido, setEjercicioElegido] = useState<number | null>(null);

  const donante = donantes.find((d) => d.id === donanteId) ?? null;
  const importes = useMemo(
    () => (donante ? importesAnualesDonante(donaciones, donante.id) : {}),
    [donaciones, donante],
  );
  const ejercicio = ejercicioElegido ?? ultimoEjercicio(importes);
  const fiscal = donante ? calcularFiscalDonante(donante.tipo, importes, ejercicio) : null;
  const anios = [ejercicio - 2, ejercicio - 1, ejercicio];

  // Simulador libre
  const [tipoSim, setTipoSim] = useState<TipoDonante>('FISICA');
  const [importeSim, setImporteSim] = useState('');
  const [recSim, setRecSim] = useState(false);
  const [ejSim, setEjSim] = useState(EJERCICIOS_DISPONIBLES[EJERCICIOS_DISPONIBLES.length - 1]);

  let errorSim = '';
  let resultadoSim: ReturnType<typeof calcularDeduccion> | null = null;
  let importeNum = 0;
  if (importeSim.trim() !== '') {
    const texto = importeSim.trim().replace(/\./g, '').replace(',', '.');
    const v = validarImporte(texto === '' ? Number.NaN : Number(texto));
    const p = obtenerParametros(ejSim);
    if (!v.ok) errorSim = v.error;
    else if (!p.ok) errorSim = p.error;
    else {
      importeNum = v.valor;
      resultadoSim = calcularDeduccion(tipoSim, v.valor, recSim, p.valor);
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Simulador fiscal</h1>

      <div role="note" className="rounded border-2 border-amber-800 bg-amber-50 p-4 text-amber-950">
        <p className="font-semibold">Cálculo orientativo</p>
        <p>
          Estos importes son una estimación. No son asesoramiento fiscal. Consulte con un profesional antes de
          presentar su declaración.
        </p>
      </div>

      <section aria-labelledby="t-donante" className="space-y-4">
        <h2 id="t-donante" className="text-xl font-semibold">Deducción de un donante</h2>
        {donantes.length === 0 ? (
          <p>Todavía no hay donantes registrados.</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cf-donante" className={ETIQUETA}>Donante</label>
                <select
                  id="cf-donante"
                  className={CAMPO}
                  value={donanteId ?? ''}
                  onChange={(e) => {
                    setDonanteId(Number(e.target.value));
                    setEjercicioElegido(null);
                  }}
                >
                  {donantes.map((d) => (
                    <option key={d.id} value={d.id}>{d.nombre} ({enmascararNif(d.nif)})</option>
                  ))}
                </select>
              </div>
              <SelectorEjercicio id="cf-ejercicio" valor={ejercicio} onChange={setEjercicioElegido} />
            </div>

            {donante && fiscal && (
              <div className="space-y-4" aria-live="polite">
                <p>
                  Impuesto aplicable: <strong>{nombreImpuesto(donante.tipo)}</strong>
                  {donante.tipo === 'FISICA' ? ' (persona física).' : ' (persona jurídica).'}
                </p>
                <div>
                  <h3 className="font-semibold">Importes donados por ejercicio</h3>
                  <ul className="mt-1 space-y-1">
                    {anios.map((a) => (
                      <li key={a}>{a}: {euros(importes[a] ?? 0)}</li>
                    ))}
                  </ul>
                </div>
                {!fiscal.ok ? (
                  <ErrorAlerta id="cf-error" mensaje={fiscal.error} />
                ) : (
                  <>
                    <div className="rounded border-2 border-slate-400 p-3">
                      <p className="font-semibold">
                        {fiscal.valor.recurrente ? 'Recurrencia detectada' : 'No se detecta recurrencia'}
                      </p>
                      <p>
                        {fiscal.valor.recurrente
                          ? 'Ha donado en tres años seguidos y cada año la cantidad es igual o mayor que la del año anterior. Por eso se aplica un porcentaje mayor.'
                          : 'Para que haya recurrencia hay que donar tres años seguidos, y cada año la misma cantidad o más que el año anterior. Aquí no se cumple, así que se aplica el porcentaje general.'}
                      </p>
                    </div>
                    <Desglose
                      desglose={fiscal.valor.desglose}
                      deduccion={fiscal.valor.deduccion}
                      importe={fiscal.valor.importe}
                    />
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="t-libre" className="space-y-4">
        <h2 id="t-libre" className="text-xl font-semibold">Simulador libre</h2>
        <p>Pruebe un importe cualquiera. No se guarda nada.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sim-tipo" className={ETIQUETA}>Tipo de donante</label>
            <select
              id="sim-tipo"
              className={CAMPO}
              value={tipoSim}
              onChange={(e) => setTipoSim(e.target.value as TipoDonante)}
            >
              <option value="FISICA">Persona física</option>
              <option value="JURIDICA">Persona jurídica</option>
            </select>
          </div>
          <SelectorEjercicio id="sim-ejercicio" valor={ejSim} onChange={setEjSim} />
          <div>
            <label htmlFor="sim-importe" className={ETIQUETA}>Importe en euros (por ejemplo 1250,50)</label>
            <input
              id="sim-importe"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className={CAMPO}
              value={importeSim}
              onChange={(e) => setImporteSim(e.target.value)}
              aria-invalid={errorSim !== ''}
              aria-describedby={errorSim ? 'sim-error' : undefined}
            />
          </div>
          <div className="flex items-end">
            <label htmlFor="sim-rec" className="flex min-h-11 items-center gap-2 font-medium">
              <input
                id="sim-rec"
                type="checkbox"
                className="size-6 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
                checked={recSim}
                onChange={(e) => setRecSim(e.target.checked)}
              />
              Hay recurrencia
            </label>
          </div>
        </div>
        {errorSim && <ErrorAlerta id="sim-error" mensaje={errorSim} />}
        {resultadoSim && (
          <div aria-live="polite">
            <p className="mb-2">
              Impuesto aplicable: <strong>{nombreImpuesto(tipoSim)}</strong>
            </p>
            <Desglose desglose={resultadoSim.desglose} deduccion={resultadoSim.deduccion} importe={importeNum} />
          </div>
        )}
      </section>
    </div>
  );
}
