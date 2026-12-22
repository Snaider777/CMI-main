import { clampPercent, dropDownwardLinks, findNode, insertNode, nextId, progressOf, removeNode, updateNode } from '../lib/objectives';
import { seedState } from '../data/seed';

let counter = 0;
const uid = (prefix) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;
const now = () => new Date().toISOString();

const FIELDS = {
  name: 'el nombre',
  owner: 'el responsable',
  target: 'la meta',
  weight: 'el peso',
  start: 'la fecha de inicio',
  due: 'la fecha de cierre',
  include: 'si cuenta para el total',
  drives: 'los objetivos que impulsa',
  perspective: 'la perspectiva',
};

const log = (state, entry) => ({ ...state, activity: [{ id: uid('a'), at: now(), ...entry }, ...state.activity] });
const notify = (state, entry) => ({
  ...state,
  notifications: [{ id: uid('n'), at: now(), read: false, tone: 'brand', ...entry }, ...state.notifications],
});

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function editObjective(state, { id, changes, actor }) {
  const found = findNode(state.objectives, id);
  if (!found) return state;
  const patch = { ...changes };
  if ('progress' in patch) patch.progress = clampPercent(patch.progress);
  if ('weight' in patch) patch.weight = clampPercent(patch.weight);
  const changed = Object.keys(patch).filter((key) => !same(patch[key], found.node[key]));
  if (!changed.length) return state;

  let next = { ...state, objectives: updateNode(state.objectives, id, patch) };
  if (changed.includes('perspective')) next.objectives = dropDownwardLinks(next.objectives);
  if (changed.includes('progress')) {
    next = log(next, { objectiveId: id, actor, type: 'avance', from: found.node.progress, to: patch.progress });
  }
  const others = changed.filter((key) => key !== 'progress' && FIELDS[key]);
  if (others.length) {
    next = log(next, { objectiveId: id, actor, type: 'cambio', text: `Cambió ${listText(others.map((k) => FIELDS[k]))}.` });
  }
  // Avisa cuando este objetivo, o el padre que depende de él, llega al 100%.
  for (const node of [found.node, ...found.parents]) {
    const before = progressOf(node);
    const after = progressOf(findNode(next.objectives, node.id).node);
    if (Math.round(before ?? 0) < 100 && Math.round(after ?? 0) >= 100) {
      next = notify(next, { tone: 'ok', text: `Se cumplió el objetivo ${node.id}, ${findNode(next.objectives, node.id).node.name}.`, to: `/objetivo/${node.id}` });
    }
  }
  return next;
}

const listText = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items.at(-1)}` : items[0]);

/** Código que recibirá un objetivo nuevo, sin repetir los ya eliminados. */
export function previewId(state, parentId) {
  const siblings = parentId ? (findNode(state.objectives, parentId)?.node.children ?? []) : state.objectives;
  return nextId(siblings, parentId ?? '', state.usedIds);
}

export function reducer(state, action) {
  switch (action.type) {
    case 'objective/create': {
      const { parentId, values, actor } = action;
      const id = previewId(state, parentId);
      const parent = parentId ? findNode(state.objectives, parentId)?.node : null;
      const node = {
        id, children: [], include: true, ...values,
        progress: clampPercent(values.progress), weight: clampPercent(values.weight),
        ...(parentId ? {} : { drives: values.drives ?? [], history: [] }),
      };
      // Un objetivo que tenía avance propio pasa a calcularse con sus hijos.
      const next = { ...state, objectives: insertNode(state.objectives, parentId, node) };
      return log(next, {
        objectiveId: id, actor, type: 'alta',
        text: parent ? `Se creó como parte de ${parent.id}, ${parent.name}.` : 'Se creó el objetivo.',
      });
    }
    case 'objective/edit':
      return editObjective(state, action);
    case 'objective/delete': {
      const { nodes, removed } = removeNode(state.objectives, action.id);
      if (!removed) return state;
      const gone = (id) => id === action.id || id.startsWith(`${action.id}.`);
      // Si el padre se queda sin hijos, conserva el avance que llevaba y pasa a editarse a mano.
      const parent = removed.parentId && findNode(state.objectives, removed.parentId).node;
      const orphaned = parent && parent.children.length === 1;
      return {
        ...state,
        objectives: orphaned ? updateNode(nodes, parent.id, { progress: clampPercent(progressOf(parent)) }) : nodes,
        tasks: state.tasks.filter((t) => !gone(t.objectiveId)),
        usedIds: [...state.usedIds, action.id],
      };
    }
    case 'objective/restore': {
      const { removed, tasks } = action;
      return {
        ...state,
        objectives: insertNode(state.objectives, removed.parentId, removed.node, removed.index),
        tasks: [...state.tasks, ...tasks.filter((t) => !state.tasks.some((x) => x.id === t.id))],
        usedIds: state.usedIds.filter((id) => id !== removed.node.id),
      };
    }
    case 'objective/note':
      return log(state, { objectiveId: action.id, actor: action.actor, type: 'nota', text: action.text });
    case 'task/create':
      return { ...state, tasks: [...state.tasks, { id: uid('t'), doneAt: null, ...action.values }] };
    case 'task/toggle': {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      const doneAt = task.doneAt ? null : now().slice(0, 10);
      const next = { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, doneAt } : t)) };
      return log(next, {
        objectiveId: task.objectiveId, actor: action.actor, type: 'tarea',
        text: `${doneAt ? 'Terminó' : 'Reabrió'} la tarea "${task.title}".`,
      });
    }
    case 'user/create': {
      const user = { id: uid('u'), active: true, ...action.values };
      return notify({ ...state, users: [...state.users, user] }, { text: `Se creó la cuenta de ${user.name}.`, to: '/usuarios/roles' });
    }
    case 'user/update': {
      const before = state.users.find((u) => u.id === action.id);
      const next = { ...state, users: state.users.map((u) => (u === before ? { ...u, ...action.changes } : u)) };
      const name = action.changes.name;
      if (!before || !name || name === before.name) return next;
      // La unidad cambia de nombre también donde figura como responsable.
      const rename = (nodes) =>
        nodes.map((n) => ({ ...n, owner: n.owner === before.name ? name : n.owner, children: rename(n.children ?? []) }));
      return {
        ...next,
        objectives: rename(state.objectives),
        tasks: state.tasks.map((t) => (t.owner === before.name ? { ...t, owner: name } : t)),
      };
    }
    case 'role/toggle':
      return {
        ...state,
        roles: state.roles.map((role) => {
          if (role.id !== action.role) return role;
          const has = role.permissions.includes(action.permission);
          return { ...role, permissions: has ? role.permissions.filter((p) => p !== action.permission) : [...role.permissions, action.permission] };
        }),
      };
    case 'notification/read':
      return { ...state, notifications: state.notifications.map((n) => (!action.id || n.id === action.id ? { ...n, read: action.read ?? true } : n)) };
    case 'cutoff':
      return { ...state, cutoff: action.value };
    case 'reset':
      return seedState();
    default:
      return state;
  }
}
