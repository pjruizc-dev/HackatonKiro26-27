import { Scale, ShieldCheck } from 'lucide-react';

interface PieLegalProps {
  onNavegar: (idVista: string) => void;
}

const ENLACE =
  'inline-flex min-h-11 min-w-11 items-center gap-2 rounded px-2 font-medium text-blue-800 underline ' +
  'hover:text-blue-950 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-900';

export function PieLegal({ onNavegar }: PieLegalProps) {
  const ir = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavegar(id);
  };

  return (
    <footer className="border-t border-slate-300 bg-slate-100 px-4 py-4 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Información legal">
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            <li>
              <a href="#aviso-legal" className={ENLACE} onClick={ir('aviso-legal')}>
                <Scale aria-hidden="true" className="size-5" />
                Aviso Legal
              </a>
            </li>
            <li>
              <a href="#privacidad" className={ENLACE} onClick={ir('privacidad')}>
                <ShieldCheck aria-hidden="true" className="size-5" />
                Política de Privacidad
              </a>
            </li>
          </ul>
        </nav>
        <p className="mt-2 text-sm">
          Estos textos son orientativos y pertenecen a un prototipo. No tienen validez legal.
        </p>
      </div>
    </footer>
  );
}
