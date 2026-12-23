import { describe, expect, it } from 'vitest';
import { cutoffError, parsePercent } from './validate';

describe('número de 0 a 100', () => {
  it('acepta los límites y redondea los decimales', () => {
    expect(['0', '100', ' 45 ', '7.5', 30].map(parsePercent)).toEqual([0, 100, 45, 8, 30]);
  });
  it('rechaza lo que se pasa en vez de recortarlo', () => {
    expect(['4546', '750', '101', '100.4', '-1', '', ' ', 'x'].map(parsePercent)).toEqual(Array(8).fill(null));
  });
});

describe('fecha de corte', () => {
  const check = (value) => cutoffError(value, '2026-02-01', '2026-12-11');
  it('acepta los límites', () => {
    expect([check('2026-02-01'), check('2026-11-15'), check('2026-12-11')]).toEqual(['', '', '']);
  });
  it('explica el rango si está fuera, vacía o a medio escribir', () => {
    for (const value of ['', '2026-01-31', '2026-12-31', '0202-11-15']) {
      expect(check(value)).toBe('Elige una fecha entre el 1 feb 2026 y el 11 dic 2026.');
    }
  });
});
