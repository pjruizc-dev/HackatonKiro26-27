import { describe, it, expect } from 'vitest';
import { enmascararNif } from './enmascarar';

describe('enmascararNif', () => {
  it('oculta todo salvo los últimos 4 caracteres', () => {
    expect(enmascararNif('12345678Z')).toBe('*****678Z');
  });
  it('no contiene los primeros caracteres del NIF', () => {
    expect(enmascararNif('12345678Z')).not.toContain('12345');
  });
});
