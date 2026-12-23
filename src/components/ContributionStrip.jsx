import { useEffect, useState } from 'react';
import { contributions, plannedOf, statusOf, totalOf } from '../lib/objectives';
import { percent } from '../lib/format';

/** La franja se llena solo la primera vez que se ve, no en cada regreso a Inicio. */
let played = false;

/**
 * La regla del total hecha dibujo. Cada columna es un objetivo, su ancho es su peso y lo lleno es su avance,
 * así que el área llena es exactamente el avance institucional. El color es su estado.
 */
export function ContributionStrip({ objectives, cutoff, active, onActive, tall = false }) {
  const [first] = useState(() => !played);
  useEffect(() => {
    // La de la entrada no cuenta, para no gastar la de Inicio.
    if (!tall) played = true;
  }, [tall]);
  const parts = contributions(objectives).filter((c) => c.counts);
  const label = `Composición del avance institucional, ${percent(totalOf(objectives))}. ${parts
    .map((c) => `${c.node.name}, pesa ${Math.round(c.share)}% y lleva ${percent(c.progress)}, ${statusOf(c.node, cutoff).label.toLowerCase()}`)
    .join('. ')}.`;
  return (
    <div className={`strip ${tall ? 'strip-tall' : ''} ${first ? 'is-first' : ''}`} role="img" aria-label={label} onPointerLeave={() => onActive?.(null)}>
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
