import { describe, expect, it } from 'vitest';
import { seedState } from '../data/seed';
import { findNode } from '../lib/objectives';
import { UNDO_LIMIT, historyReducer, withHistory } from './history';

const actor = 'Prueba';
const play = (history, ...actions) => actions.reduce(historyReducer, history);
const edit = (id, progress) => ({ type: 'objective/edit', id, changes: { progress }, actor });
const undo = { type: 'undo' };
const progress = (history, id) => findNode(history.present.objectives, id).node.progress;

describe('deshacer', () => {
  it('una eliminación se recupera aunque después haya otra edición', () => {
    const start = withHistory(seedState());
    const after = play(start, { type: 'objective/delete', id: '5.2' }, { type: 'objective/edit', id: '1', changes: { weight: 11 }, actor });
    expect(after.past.map((p) => p.label)).toEqual(['el cambio de peso de 1', expect.stringMatching(/^la eliminación de 5\.2, /)]);
    expect(play(after, undo, undo).present).toEqual(start.present);
  });
  it('un objetivo borrado vuelve con sus tareas y libera su código', () => {
    const start = withHistory(seedState());
    const gone = play(start, { type: 'objective/delete', id: '3' });
    expect(gone.present.usedIds).toEqual(['3']);
    expect(play(gone, undo).present).toEqual(start.present);
  });
  it('los avances se deshacen de a uno, del último al primero', () => {
    const history = play(withHistory(seedState()), edit('5.2', 45), edit('5.2', 60));
    expect(progress(play(history, undo), '5.2')).toBe(45);
    expect(progress(play(history, undo, undo), '5.2')).toBe(30);
  });
  it('no se lleva una nota, una tarea ni una cuenta creadas después', () => {
    const values = { title: 'Nueva', objectiveId: '5.1', due: '2026-10-10', owner: 'X' };
    const history = play(
      withHistory(seedState()), edit('5.2', 45),
      { type: 'objective/note', id: '5.1', actor, text: 'Nota' }, { type: 'task/create', values }, { type: 'user/create', values: { name: 'Cuenta', role: 'lector' } },
    );
    const back = play(history, undo).present;
    expect(back.users).toHaveLength(seedState().users.length);
    expect(back.tasks.at(-1).title).toBe('Nueva');
    expect(back.activity[0].text).toBe('Nota');
    expect(progress(play(history, undo), '5.2')).toBe(45);
  });
  it('conserva la fecha de corte y lo leído, que no ocupan un lugar', () => {
    const history = play(withHistory(seedState()), edit('5.2', 45), { type: 'cutoff', value: '2026-10-15' }, { type: 'notification/read' });
    expect(history.past).toHaveLength(1);
    const { present } = play(history, undo);
    expect(present.cutoff).toBe('2026-10-15');
    expect(present.notifications.every((n) => n.read)).toBe(true);
  });
  it('guarda como máximo los últimos cambios y no registra lo que no cambia nada', () => {
    const many = Array.from({ length: UNDO_LIMIT + 5 }, (_, i) => edit('5.2', i + 40));
    const history = play(withHistory(seedState()), ...many);
    expect(history.past).toHaveLength(UNDO_LIMIT);
    expect(play(history, edit('5.2', progress(history, '5.2')))).toBe(history);
    const [user] = history.present.users;
    expect(play(history, { type: 'user/update', id: user.id, changes: { name: user.name } })).toBe(history);
  });
  it('restaurar los datos o cambiar de cuenta lo vacía', () => {
    const history = play(withHistory(seedState()), edit('5.2', 45));
    expect(play(history, { type: 'reset' }).past).toEqual([]);
    const other = play(history, { type: 'history/clear' });
    expect(other.present).toBe(history.present);
    expect(play(other, undo)).toBe(other);
  });
  it('dice qué se crea con su código', () => {
    const values = { name: 'Nuevo', owner: 'X', weight: 10, progress: 0 };
    expect(play(withHistory(seedState()), { type: 'objective/create', parentId: null, values, actor }).past[0].label).toBe('la creación de 11');
  });
});
