import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Building2, Calculator, FileCheck2, FileSpreadsheet, HandCoins, Home, Users } from 'lucide-react';
import { Certificados, VistaDonaciones } from './Certificados';
import { iniciarBD, suscribirErrores } from '../services/db';
import { vistaDesdeHash } from '../services/navegacion';
import { Layout, type ItemNavegacion } from './Layout';
import { CalculoFiscal } from './CalculoFiscal';
import { Donantes } from './Donantes';
import { FichaEntidad } from './FichaEntidad';
import { Modelo182 } from './Modelo182';
import { VistaAvisoLegal, VistaInicio, VistaPrivacidad } from './VistasBasicas';

interface Vista {
  id: string;
  etiqueta: string;
  icono: ReactNode;
  componente: ComponentType;
  /** Si es false, no aparece en el menú (p. ej. páginas legales del pie). */
  enMenu: boolean;
}

const icono = (I: typeof Home) => <I aria-hidden="true" className="size-5" />;

/**
 * Registro de vistas. Para añadir Donantes, Donaciones o Certificados basta con
 * añadir una entrada aquí.
 */
const VISTAS: Vista[] = [
  { id: 'inicio', etiqueta: 'Inicio', icono: icono(Home), componente: VistaInicio, enMenu: true },
  { id: 'entidad', etiqueta: 'Entidad', icono: icono(Building2), componente: FichaEntidad, enMenu: true },
  { id: 'donantes', etiqueta: 'Donantes', icono: icono(Users), componente: Donantes, enMenu: true },
  { id: 'donaciones', etiqueta: 'Donaciones', icono: icono(HandCoins), componente: VistaDonaciones, enMenu: true },
  { id: 'certificados', etiqueta: 'Certificados', icono: icono(FileCheck2), componente: Certificados, enMenu: true },
  { id: 'simulador-fiscal', etiqueta: 'Simulador fiscal', icono: icono(Calculator), componente: CalculoFiscal, enMenu: true },
  { id: 'modelo-182', etiqueta: 'Modelo 182', icono: icono(FileSpreadsheet), componente: Modelo182, enMenu: true },
  { id: 'aviso-legal', etiqueta: 'Aviso Legal', icono: null, componente: VistaAvisoLegal, enMenu: false },
  { id: 'privacidad', etiqueta: 'Política de Privacidad', icono: null, componente: VistaPrivacidad, enMenu: false },
];

const IDS_VISTAS = VISTAS.map((v) => v.id);

type Estado = 'cargando' | 'listo' | 'error';

export function App() {
  const [vistaId, setVistaId] = useState(() => vistaDesdeHash(window.location.hash, IDS_VISTAS, 'inicio'));

  // Única función de navegación (menú y pie): actualiza el hash y la vista.
  const navegar = useCallback((id: string) => {
    if (!IDS_VISTAS.includes(id)) return;
    setVistaId(id);
    if (window.location.hash !== `#${id}`) window.location.hash = id;
  }, []);

  // Atrás/Adelante o edición de la URL.
  useEffect(() => {
    const alCambiarHash = () => {
      const hash = window.location.hash;
      if (hash === '#contenido-principal') return;
      setVistaId(vistaDesdeHash(hash, IDS_VISTAS, 'inicio'));
    };
    window.addEventListener('hashchange', alCambiarHash);
    return () => window.removeEventListener('hashchange', alCambiarHash);
  }, []);
  const [estado, setEstado] = useState<Estado>('cargando');
  const [errores, setErrores] = useState<string[]>([]);

  const arrancar = useCallback(() => {
    setEstado('cargando');
    setErrores([]);
    iniciarBD().then(
      () => setEstado('listo'),
      (e: unknown) => {
        setErrores((prev) => [
          ...prev,
          e instanceof Error ? e.message : 'No se pudo iniciar la base de datos.',
        ]);
        setEstado('error');
      },
    );
  }, []);

  useEffect(() => {
    const cancelar = suscribirErrores((m) => setErrores((prev) => (prev.includes(m) ? prev : [...prev, m])));
    arrancar();
    return cancelar;
  }, [arrancar]);

  const items: ItemNavegacion[] = VISTAS.filter((v) => v.enMenu).map(({ id, etiqueta, icono }) => ({
    id,
    etiqueta,
    icono,
  }));
  const Actual = (VISTAS.find((v) => v.id === vistaId) ?? VISTAS[0]).componente;

  return (
    <Layout items={items} vistaActual={vistaId} onNavegar={navegar}>
      {errores.length > 0 && (
        <div role="alert" className="mb-4 rounded border-2 border-red-800 bg-red-50 p-4 text-red-900">
          {errores.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}
      {estado === 'cargando' && (
        <p role="status" className="text-lg">
          Cargando los datos…
        </p>
      )}
      {estado === 'error' && (
        <button
          type="button"
          onClick={arrancar}
          className="inline-flex min-h-11 min-w-11 items-center rounded bg-blue-900 px-4 font-medium text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Intentar de nuevo
        </button>
      )}
      {estado === 'listo' && <Actual />}
    </Layout>
  );
}
