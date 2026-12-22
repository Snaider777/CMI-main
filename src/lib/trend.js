import { MONTHS } from '../data/seed';
import { plannedOf, plannedTotal, progressOf, totalOf, weightedAverage } from './objectives';

const lastDay = (ym) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0)).toISOString().slice(0, 10);
const past = (cutoff) => MONTHS.filter((m) => m < cutoff.slice(0, 7));

/** Meses guardados más el valor vivo de la fecha de corte, que cambia al editar. */
export function objectiveTrend(node, cutoff) {
  const months = past(cutoff);
  return [
    ...months.map((month, i) => ({ month, real: node.history?.[i] ?? null, plan: plannedOf(node, lastDay(month)) })),
    { month: cutoff.slice(0, 7), real: progressOf(node), plan: plannedOf(node, cutoff) },
  ];
}

export function totalTrend(nodes, cutoff) {
  const included = nodes.filter((n) => n.include);
  return [
    ...past(cutoff).map((month, i) => ({
      month,
      real: weightedAverage(included.map((n) => ({ value: n.history?.[i], weight: n.weight }))),
      plan: plannedTotal(nodes, lastDay(month)),
    })),
    { month: cutoff.slice(0, 7), real: totalOf(nodes), plan: plannedTotal(nodes, cutoff) },
  ];
}
