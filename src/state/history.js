import { findNode } from '../lib/objectives';
import { previewId, reducer } from './reducer';

/** Cuántos cambios se pueden deshacer. Viven en memoria, no se guardan con los datos. */
export const UNDO_LIMIT = 20;
/** No son trabajo que se pueda perder, así que no ocupan un lugar ni se revierten. */
const UNTRACKED = new Set(['notification/read', 'cutoff']);
const FIELD = { progress: 'el cambio de avance de', weight: 'el cambio de peso de', include: 'el cambio de Incluir de' };

/** Lo que se lee en el botón y en el aviso, siempre después de "Deshacer" o "Se deshizo". */
function describe(state, action) {
  const task = () => state.tasks.find((t) => t.id === action.id)?.title;
  const user = () => state.users.find((u) => u.id === action.id)?.name;
  switch (action.type) {
    case 'objective/create':
      return `la creación de ${previewId(state, action.parentId)}`;
    case 'objective/edit': {
      const keys = Object.keys(action.changes);
      return `${(keys.length === 1 && FIELD[keys[0]]) || 'los cambios de'} ${action.id}`;
    }
    case 'objective/delete':
      return `la eliminación de ${action.id}, ${findNode(state.objectives, action.id).node.name}`;
    case 'objective/note':
      return `la nota de ${action.id}`;
    case 'task/create':
      return `la creación de la tarea "${action.values.title}"`;
    case 'task/toggle':
      return `el cambio en la tarea "${task()}"`;
    case 'user/create':
      return `la creación de la cuenta de ${action.values.name}`;
    case 'user/update':
      return `los cambios en la cuenta de ${user()}`;
    case 'role/toggle':
      return `el cambio de permisos de ${state.roles.find((r) => r.id === action.role)?.name}`;
    default:
      return 'el último cambio';
  }
}

/** Vuelve al estado guardado, pero conserva la fecha de corte y los avisos que ya se leyeron. */
function restore(saved, present) {
  const read = new Map(present.notifications.map((n) => [n.id, n.read]));
  return {
    ...saved,
    cutoff: present.cutoff,
    notifications: saved.notifications.map((n) => ({ ...n, read: read.get(n.id) ?? n.read })),
  };
}

export const withHistory = (present) => ({ present, past: [] });

/**
 * Envuelve al reductor y guarda el estado previo de cada cambio, el más reciente primero.
 * Registra también tareas, notas y cuentas, porque deshacer vuelve a una foto completa
 * y sin ese registro se llevaría lo creado después.
 */
export function historyReducer(history, action) {
  const { present, past } = history;
  if (action.type === 'undo') {
    return past.length ? { present: restore(past[0].state, present), past: past.slice(1) } : history;
  }
  if (action.type === 'history/clear') return past.length ? withHistory(present) : history;
  const next = reducer(present, action);
  if (next === present) return history;
  if (action.type === 'reset') return withHistory(next);
  if (UNTRACKED.has(action.type)) return { present: next, past };
  return { present: next, past: [{ label: describe(present, action), state: present }, ...past].slice(0, UNDO_LIMIT) };
}
