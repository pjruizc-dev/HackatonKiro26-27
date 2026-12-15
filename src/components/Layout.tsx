import { useEffect, useRef, type ReactNode } from 'react';
import { PieLegal } from './PieLegal';
import { ControlesAccesibilidad } from './ControlesAccesibilidad';

export interface ItemNavegacion {
  id: string;
  etiqueta: string;
  icono: ReactNode;
}

interface LayoutProps {
  items: ItemNavegacion[];
  vistaActual: string;
  onNavegar: (idVista: string) => void;
  children: ReactNode;
}

const FOCO = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';

export function Layout({ items, vistaActual, onNavegar, children }: LayoutProps) {
  const principal = useRef<HTMLElement>(null);
  const primeraVez = useRef(true);

  // Al cambiar de vista, el foco pasa al contenido para lectores de pantalla y teclado.
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    principal.current?.focus();
    window.scrollTo(0, 0);
  }, [vistaActual]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#contenido-principal"
        className={`sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded focus:bg-blue-900 focus:px-4 focus:text-white ${FOCO}`}
        onClick={(e) => {
          e.preventDefault();
          principal.current?.focus();
        }}
      >
        Saltar al contenido principal
      </a>

      <header className="border-b border-slate-300 bg-slate-100 px-4 py-3">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xl font-bold">KiroDonaciones</p>
            <ControlesAccesibilidad />
          </div>
          <nav aria-label="Principal" className="mt-3 border-t border-slate-300 pt-3">
            <ul className="flex flex-wrap gap-2">
              {items.map((item) => {
                const activo = item.id === vistaActual;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={activo ? 'page' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavegar(item.id);
                      }}
                      className={`inline-flex min-h-11 min-w-11 items-center gap-2 rounded px-3 font-medium transition-colors motion-reduce:transition-none ${FOCO} ${
                        activo
                          ? 'bg-blue-900 font-bold text-white underline decoration-2 underline-offset-4'
                          : 'bg-white text-blue-900 ring-1 ring-blue-900 hover:bg-blue-50'
                      }`}
                    >
                      {item.icono}
                      {item.etiqueta}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="contenido-principal"
        ref={principal}
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 focus:outline-none"
      >
        {children}
      </main>

      <PieLegal onNavegar={onNavegar} />
    </div>
  );
}
