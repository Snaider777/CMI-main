import { contributions, plannedOf, statusOf, totalOf } from '../lib/objectives';
import { percent } from '../lib/format';

/**
 * La regla del total hecha dibujo. Cada columna es un objetivo, su ancho es su peso y lo lleno es su avance,
 * así que el área llena es exactamente el avance institucional.
 */
export function ContributionStrip({ objectives, cutoff, active, onActive, tall = false }) {
  const parts = contributions(objectives).filter((c) => c.counts);
  const label = `Composición del avance institucional, ${percent(totalOf(objectives))}. ${parts
    .map((c) => `${c.node.name}, pesa ${Math.round(c.share)}% y lleva ${percent(c.progress)}`)
    .join('. ')}.`;
  return (
    <div className={`strip ${tall ? 'strip-tall' : ''}`} role="img" aria-label={label} onPointerLeave={() => onActive?.(null)}>
      {parts.map(({ node, progress, share }, index) => {
        const status = statusOf(node, cutoff);
        return (
          <div
            key={node.id}
            className={`strip-part tone-${status.tone} ${active === node.id ? 'is-active' : ''}`}
            style={{ '--share': share, '--value': `${progress}%`, '--plan': `${plannedOf(node, cutoff)}%`, '--i': index }}
            onPointerEnter={() => onActive?.(node.id)}
          >
            <div className="strip-column">
              <span className="strip-fill" />
              <span className="strip-plan" />
            </div>
            <span className="strip-code">{node.id}</span>
          </div>
        );
      })}
    </div>
  );
}
