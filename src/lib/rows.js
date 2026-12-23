import { matches } from './format';
import { plannedOf, progressOf, statusOf } from './objectives';

/** Una fila por objetivo con lo ya calculado, para que ordenar y filtrar usen lo mismo que se ve. */
export function buildRows(nodes, cutoff, perspective) {
  return nodes.map((node) => {
    const area = perspective ?? node.perspective;
    return {
      node,
      perspective: area,
      progress: progressOf(node),
      planned: plannedOf(node, cutoff),
      status: statusOf(node, cutoff),
      children: buildRows(node.children ?? [], cutoff, area),
    };
  });
}

/** Si la fila cumple por sí misma. Las que solo se ven porque contienen un resultado no cuentan. */
export function isHit(row, { status, perspective, query }) {
  return (
    (!status || row.status.id === status) &&
    (!perspective || row.perspective === perspective) &&
    (!query || matches(`${row.node.id} ${row.node.name} ${row.node.owner}`, query))
  );
}

export const countHits = (rows, filter) =>
  rows.reduce((sum, row) => sum + (isHit(row, filter) ? 1 : 0) + countHits(row.children, filter), 0);

const SORTABLE = ['name', 'owner', 'due', 'weight', 'progress', 'status'];

/** El orden viaja en la dirección como progress-asc. Lo que no se reconoce se ignora. */
export function parseSort(text) {
  const [id, way] = (text ?? '').split('-');
  return SORTABLE.includes(id) && (way === 'asc' || way === 'desc') ? [{ id, desc: way === 'desc' }] : [];
}

export const formatSort = ([sort] = []) => (sort ? `${sort.id}-${sort.desc ? 'desc' : 'asc'}` : '');
