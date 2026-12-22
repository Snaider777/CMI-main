import { describe, expect, it } from 'vitest';
import { seedState } from '../data/seed';
import { findNode, progressOf } from '../lib/objectives';
import { previewId, reducer } from './reducer';

const actor = 'Prueba';

describe('reducer', () => {
  it('guarda el avance dentro de 0 a 100 y lo escribe en el historial', () => {
    const next = reducer(seedState(), { type: 'objective/edit', id: '7.2', changes: { progress: 340 }, actor });
    expect(findNode(next.objectives, '7.2').node.progress).toBe(100);
    expect(next.activity[0]).toMatchObject({ objectiveId: '7.2', type: 'avance', from: 36, to: 100, actor });
  });
  it('avisa cuando el padre se cumple por su último hijo', () => {
    const next = reducer(seedState(), { type: 'objective/edit', id: '7.2', changes: { progress: 100 }, actor });
    expect(next.notifications.slice(0, 2).map((n) => n.to).sort()).toEqual(['/objetivo/7', '/objetivo/7.2']);
  });
  it('no escribe historial si nada cambió', () => {
    const state = seedState();
    expect(reducer(state, { type: 'objective/edit', id: '7.2', changes: { progress: 36 }, actor })).toBe(state);
  });
  it('borra con sus tareas y al deshacer queda como antes', () => {
    const state = seedState();
    const found = findNode(state.objectives, '3');
    const tasks = state.tasks.filter((t) => t.objectiveId.startsWith('3.'));
    const without = reducer(state, { type: 'objective/delete', id: '3' });
    expect(findNode(without.objectives, '3.1.2')).toBeNull();
    expect(without.tasks).toHaveLength(state.tasks.length - tasks.length);
    const back = reducer(without, { type: 'objective/restore', removed: { node: found.node, parentId: null, index: 2 }, tasks });
    expect(back.objectives).toEqual(state.objectives);
    expect(back.tasks.map((t) => t.id).sort()).toEqual(state.tasks.map((t) => t.id).sort());
    expect(back.usedIds).toEqual([]);
  });
  it('un código borrado no se vuelve a entregar', () => {
    const next = reducer(seedState(), { type: 'objective/delete', id: '10' });
    expect(previewId(next, null)).toBe('11');
  });
  it('un sub objetivo nuevo entra en el cálculo de su padre', () => {
    const values = { name: 'Nuevo', owner: 'X', target: '', weight: 100, progress: 0, start: '2026-01-12', due: '2026-12-11' };
    const next = reducer(seedState(), { type: 'objective/create', parentId: '9', values, actor });
    expect(findNode(next.objectives, '9.3').node.name).toBe('Nuevo');
    expect(progressOf(findNode(next.objectives, '9').node)).toBeCloseTo((85 * 60 + 60 * 40) / 200, 8);
  });
  it('al cambiar el nombre de una unidad conserva sus objetivos y tareas', () => {
    const state = seedState();
    const next = reducer(state, { type: 'user/update', id: 'u1', changes: { name: 'Oficina del Plan' } });
    expect(findNode(next.objectives, '5.2').node.owner).toBe('Oficina del Plan');
    expect(next.tasks.find((t) => t.id === 't2').owner).toBe('Oficina del Plan');
    expect(findNode(next.objectives, '7').node.owner).toBe('Dirección de Investigación');
  });
  it('el permiso de un rol se prende y se apaga', () => {
    const on = reducer(seedState(), { type: 'role/toggle', role: 'lector', permission: 'editar' });
    expect(on.roles.find((r) => r.id === 'lector').permissions).toEqual(['editar']);
    const off = reducer(on, { type: 'role/toggle', role: 'lector', permission: 'editar' });
    expect(off.roles.find((r) => r.id === 'lector').permissions).toEqual([]);
  });
});
