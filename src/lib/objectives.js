/**
 * Reglas del árbol de objetivos. Funciones puras, sin React, para poder probarlas solas.
 *
 * Regla de avance
 * 1. Un objetivo sin hijos vale lo que se escribe en su porcentaje.
 * 2. Un objetivo con hijos vale el promedio de sus hijos incluidos, ponderado por su peso.
 *    Los hijos sin la casilla Incluir, o con peso cero, no cuentan.
 * 3. Si no queda ningún hijo que cuente, el avance es null y se muestra "Sin datos".
 * 4. El total institucional aplica la misma regla a los objetivos principales.
 */

export const PERSPECTIVES = [
  { id: 'financiera', name: 'Financiera', question: '¿Con qué recursos se sostiene?' },
  { id: 'sociedad', name: 'Estudiantes y sociedad', question: '¿A quién le sirve?' },
  { id: 'procesos', name: 'Procesos internos', question: '¿Qué hay que hacer bien?' },
  { id: 'aprendizaje', name: 'Aprendizaje y crecimiento', question: '¿Con qué capacidades?' },
];

export const STATUS = {
  cumplido: { id: 'cumplido', label: 'Cumplido', tone: 'ok' },
  ruta: { id: 'ruta', label: 'En ruta', tone: 'brand' },
  riesgo: { id: 'riesgo', label: 'En riesgo', tone: 'warn' },
  atrasado: { id: 'atrasado', label: 'Atrasado', tone: 'danger' },
  nada: { id: 'nada', label: 'Sin datos', tone: 'muted' },
};

/** Puntos por debajo de lo planificado que todavía se consideran normales. */
export const RISK_MARGIN = 10;
export const LATE_MARGIN = 25;
export const STATUS_RULE = `En ruta, hasta ${RISK_MARGIN} puntos bajo el plan. En riesgo, hasta ${LATE_MARGIN}. Atrasado, más de ${LATE_MARGIN} o con el cierre vencido.`;

const DAY = 86_400_000;
const time = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const clampPercent = (value) => Math.min(100, Math.max(0, Math.round(Number(value) || 0)));

export const isLeaf = (node) => !node.children?.length;

export function weightedAverage(items) {
  let sum = 0;
  let weights = 0;
  for (const { value, weight } of items) {
    if (value === null || value === undefined || !(weight > 0)) continue;
    sum += value * weight;
    weights += weight;
  }
  return weights ? sum / weights : null;
}

const counted = (nodes) => nodes.filter((n) => n.include && n.weight > 0);

/** Avance sin redondear, para no arrastrar error al subir de nivel. */
export function progressOf(node) {
  if (isLeaf(node)) return node.progress ?? 0;
  return totalOf(node.children);
}

export function totalOf(nodes) {
  return weightedAverage(counted(nodes).map((n) => ({ value: progressOf(n), weight: n.weight })));
}

/** Avance que debería llevar un objetivo en la fecha de corte, según sus fechas. */
export function plannedOf(node, cutoff) {
  const start = time(node.start);
  const span = time(node.due) - start;
  if (!(span > 0)) return time(cutoff) >= start ? 100 : 0;
  return Math.min(100, Math.max(0, ((time(cutoff) - start) / span) * 100));
}

export function plannedTotal(nodes, cutoff) {
  return weightedAverage(counted(nodes).map((n) => ({ value: plannedOf(n, cutoff), weight: n.weight })));
}

/** Mismo criterio para un objetivo y para una perspectiva completa. */
export function classify(progress, planned, overdue = false) {
  if (progress === null) return STATUS.nada;
  if (Math.round(progress) >= 100) return STATUS.cumplido;
  const gap = planned - progress;
  if (overdue || gap > LATE_MARGIN) return STATUS.atrasado;
  return gap > RISK_MARGIN ? STATUS.riesgo : STATUS.ruta;
}

export const statusOf = (node, cutoff) =>
  classify(progressOf(node), plannedOf(node, cutoff), time(node.due) < time(cutoff));

/** Puntos que le faltan para ir como pedía el plan. Negativo si va adelante, cero si no hay datos. */
export function gapOf(node, cutoff) {
  const progress = progressOf(node);
  return progress === null ? 0 : plannedOf(node, cutoff) - progress;
}

export const daysUntil = (due, cutoff) => Math.round((time(due) - time(cutoff)) / DAY);

/** Cuánto aporta cada hijo al avance de su padre. La suma de los aportes es el avance. */
export function contributions(nodes) {
  const total = counted(nodes).reduce((sum, n) => (progressOf(n) === null ? sum : sum + n.weight), 0);
  return nodes.map((node) => {
    const progress = progressOf(node);
    const counts = node.include && node.weight > 0 && progress !== null && total > 0;
    const share = counts ? (node.weight / total) * 100 : 0;
    return { node, progress, counts, share, points: counts ? (progress * share) / 100 : 0 };
  });
}

/** Qué parte de su padre y del total es un objetivo. Es null si él o uno de sus padres no cuenta. */
export function shareOf(roots, id) {
  const found = findNode(roots, id);
  if (!found) return null;
  const path = [...found.parents, found.node];
  let ofTotal = 100;
  let ofParent = 100;
  for (const [i, node] of path.entries()) {
    const part = contributions(i ? path[i - 1].children : roots).find((c) => c.node.id === node.id);
    if (!part.counts) return null;
    ofParent = part.share;
    ofTotal = (ofTotal * part.share) / 100;
  }
  return { ofParent, ofTotal };
}

/**
 * Objetivos sin hijos con lo que cada uno pesa en el total y los puntos que le resta por ir detrás del plan.
 * Sirve para decidir por dónde empezar.
 */
export function leafImpact(nodes, cutoff, share = 1) {
  return contributions(nodes).flatMap(({ node, counts, share: own }) => {
    if (!counts) return [];
    const weight = (share * own) / 100;
    if (!isLeaf(node)) return leafImpact(node.children, cutoff, weight);
    const gap = Math.max(0, plannedOf(node, cutoff) - progressOf(node));
    return [{ node, weight, gap, lost: weight * gap }];
  });
}

export function findNode(nodes, id, parents = []) {
  for (const node of nodes) {
    if (node.id === id) return { node, parents };
    const found = node.children && findNode(node.children, id, [...parents, node]);
    if (found) return found;
  }
  return null;
}

export function flatten(nodes, depth = 0, root = null) {
  return nodes.flatMap((node) => {
    const top = root ?? node;
    return [{ node, depth, root: top }, ...flatten(node.children ?? [], depth + 1, top)];
  });
}

export function updateNode(nodes, id, change) {
  return nodes.map((node) => {
    if (node.id === id) return { ...node, ...(typeof change === 'function' ? change(node) : change) };
    return node.children?.length ? { ...node, children: updateNode(node.children, id, change) } : node;
  });
}

/** El código no se reutiliza ni se recalcula, así los enlaces a un objetivo siguen sirviendo. */
export function nextId(siblings, parentId = '', used = []) {
  const last = [...siblings.map((n) => n.id), ...used]
    .filter((id) => (parentId ? id.startsWith(`${parentId}.`) : true))
    .map((id) => Number((parentId ? id.slice(parentId.length + 1) : id).split('.')[0]) || 0);
  const next = Math.max(0, ...last) + 1;
  return parentId ? `${parentId}.${next}` : `${next}`;
}

export function insertNode(nodes, parentId, node, index = Infinity) {
  if (!parentId) return [...nodes.slice(0, index), node, ...nodes.slice(index)];
  return updateNode(nodes, parentId, (parent) => {
    const children = parent.children ?? [];
    return { children: [...children.slice(0, index), node, ...children.slice(index)] };
  });
}

export function removeNode(nodes, id) {
  const found = findNode(nodes, id);
  if (!found) return { nodes, removed: null };
  const parent = found.parents.at(-1);
  const siblings = parent ? parent.children : nodes;
  const index = siblings.findIndex((n) => n.id === id);
  const drop = (list) =>
    list.filter((n) => n.id !== id).map((n) => (n.children?.length ? { ...n, children: drop(n.children) } : n));
  return { nodes: drop(nodes), removed: { node: found.node, parentId: parent?.id ?? null, index } };
}

/** Todo lo que sostiene a un objetivo y todo lo que él impulsa, en ambos sentidos. */
export function causalChain(roots, id) {
  const drives = new Map(roots.map((r) => [r.id, (r.drives ?? []).filter((d) => roots.some((x) => x.id === d))]));
  const walk = (start, next) => {
    const seen = new Set();
    const queue = [start];
    while (queue.length) {
      for (const n of next(queue.shift())) {
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    }
    return seen;
  };
  const down = (x) => [...drives.entries()].filter(([, to]) => to.includes(x)).map(([from]) => from);
  return { effects: walk(id, (x) => drives.get(x) ?? []), causes: walk(id, down) };
}

/** El objetivo principal con problemas que alcanza a más objetivos. Es null si ninguno tiene problemas o no alcanza a otro. */
export function bestStart(roots, cutoff) {
  const urgency = { atrasado: 2, riesgo: 1 };
  const [first] = roots
    .map((node) => ({ node, status: statusOf(node, cutoff), reach: causalChain(roots, node.id).effects.size }))
    .filter((o) => urgency[o.status.id] && o.reach > 0)
    .sort((a, b) => urgency[b.status.id] - urgency[a.status.id] || b.reach - a.reach);
  return first ?? null;
}

const level = (perspective) => PERSPECTIVES.findIndex((p) => p.id === perspective);

/**
 * A quién puede impulsar un objetivo. Hacia arriba siempre, y dentro de su misma perspectiva
 * solo si el otro no lo sostiene ya, para que nunca haya ciclos.
 */
export function possibleEffects(roots, id, perspective) {
  const { causes } = causalChain(roots, id);
  return roots.filter(
    (o) => o.id !== id && (level(o.perspective) < level(perspective) || (o.perspective === perspective && !causes.has(o.id))),
  );
}

/** Quita las relaciones que quedaron apuntando hacia abajo cuando un objetivo cambia de perspectiva. */
export function dropDownwardLinks(roots) {
  const row = new Map(roots.map((r) => [r.id, level(r.perspective)]));
  return roots.map((r) => ({ ...r, drives: (r.drives ?? []).filter((d) => !row.has(d) || row.get(d) <= row.get(r.id)) }));
}
