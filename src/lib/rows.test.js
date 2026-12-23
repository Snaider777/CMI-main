import { describe, expect, it } from 'vitest';
import { CUTOFF, seedObjectives } from '../data/seed';
import { buildRows, countHits, formatSort, parseSort } from './rows';

const rows = buildRows(seedObjectives(), CUTOFF);

describe('contador de filtros', () => {
  it('no cuenta los objetivos que solo contienen un resultado', () => {
    expect(['atrasado', 'cumplido', 'riesgo'].map((status) => countHits(rows, { status }))).toEqual([9, 3, 9]);
  });
  it('los estados suman todos los objetivos', () => {
    const all = ['atrasado', 'cumplido', 'riesgo', 'ruta', 'nada'].reduce((sum, status) => sum + countHits(rows, { status }), 0);
    expect(all).toBe(countHits(rows, {}));
  });
  it('exige todos los filtros a la vez y los hijos heredan la perspectiva', () => {
    const area = countHits(rows, { perspective: 'financiera' });
    const both = countHits(rows, { perspective: 'financiera', status: 'atrasado' });
    expect(area).toBeGreaterThan(rows.filter((r) => r.perspective === 'financiera').length);
    expect(both).toBeLessThan(area);
    expect(countHits(rows, { query: 'zzz' })).toBe(0);
  });
});

describe('orden en la dirección', () => {
  it('se lee y se escribe igual', () => {
    for (const text of ['progress-asc', 'due-desc', 'name-asc']) expect(formatSort(parseSort(text))).toBe(text);
  });
  it('ignora lo que no reconoce', () => {
    for (const text of [null, '', 'progress', 'actions-asc', 'progress-up']) expect(parseSort(text)).toEqual([]);
    expect(formatSort([])).toBe('');
  });
});
