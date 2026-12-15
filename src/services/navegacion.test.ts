import { describe, expect, it } from 'vitest';
import { vistaDesdeHash } from './navegacion';

const ids = ['inicio', 'entidad', 'aviso-legal', 'privacidad'];

describe('vistaDesdeHash', () => {
  it('acepta un id válido', () => {
    expect(vistaDesdeHash('#aviso-legal', ids, 'inicio')).toBe('aviso-legal');
    expect(vistaDesdeHash('#privacidad', ids, 'inicio')).toBe('privacidad');
  });

  it('devuelve la vista por defecto con hash vacío', () => {
    expect(vistaDesdeHash('', ids, 'inicio')).toBe('inicio');
    expect(vistaDesdeHash('#', ids, 'inicio')).toBe('inicio');
  });

  it('devuelve la vista por defecto con un id inexistente', () => {
    expect(vistaDesdeHash('#no-existe', ids, 'inicio')).toBe('inicio');
  });

  it('no trata el enlace de salto como una vista', () => {
    expect(vistaDesdeHash('#contenido-principal', ids, 'inicio')).toBe('inicio');
  });

  it('ignora cadenas raras', () => {
    expect(vistaDesdeHash('#<script>', ids, 'inicio')).toBe('inicio');
    expect(vistaDesdeHash('#__proto__', ids, 'inicio')).toBe('inicio');
    expect(vistaDesdeHash('#aviso-legal%20', ids, 'inicio')).toBe('inicio');
  });
});
