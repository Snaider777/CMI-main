import { useState } from 'react';
import { useWidth } from '../../hooks/useWidth';
import { month, monthYear, percent } from '../../lib/format';

const HEIGHT = 232;
const PAD = { top: 16, right: 92, bottom: 28, left: 40 };
const TICKS = [0, 25, 50, 75, 100];

/** Una sola serie contra el plan. El puntero o las flechas recorren los meses. */
export function TrendChart({ points, label }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const plotWidth = Math.max(80, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * plotWidth : plotWidth / 2);
  const y = (v) => PAD.top + (1 - v / 100) * plotHeight;
  const line = (key) =>
    points.map((p, i) => [p[key], i]).filter(([v]) => v !== null && v !== undefined).map(([v, i], n) => `${n ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const last = points.length - 1;
  const end = points[last];
  const shown = active === null ? null : points[active];
  const near = Math.abs(y(end.real ?? 0) - y(end.plan)) < 34;
  const above = (end.real ?? 0) > end.plan;
  const every = plotWidth / points.length < 40 ? 2 : 1;

  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left - PAD.left) / plotWidth) * last);
    setActive(Math.min(last, Math.max(0, index)));
  };
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(last, Math.max(0, (current ?? last) + step)));
  };

  return (
    <div className="trend" ref={ref}>
      <div
        className="trend-plot"
        role="group"
        tabIndex={0}
        aria-label={`${label}. Usa las flechas izquierda y derecha para recorrer los meses.`}
        onPointerMove={move}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        <svg width={width} height={HEIGHT} aria-hidden="true" focusable="false">
          {TICKS.map((t) => (
            <g key={t}>
              <line className="grid" x1={PAD.left} x2={PAD.left + plotWidth} y1={y(t)} y2={y(t)} />
              <text className="axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">{t}%</text>
            </g>
          ))}
          {points.map((p, i) => (last - i) % every === 0 && (
            <text key={p.month} className="axis" x={x(i)} y={HEIGHT - 8} textAnchor="middle">{month(p.month)}</text>
          ))}
          <path className="trend-area" d={`${line('real')}L${x(last)} ${y(0)}L${x(points.findIndex((p) => p.real !== null))} ${y(0)}Z`} />
          <path className="trend-plan" d={line('plan')} />
          <path className="trend-line" d={line('real')} pathLength="1" />
          {shown && <line className="crosshair" x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotHeight} />}
          {(shown ?? end).real !== null && <circle className="trend-dot" cx={x(shown ? active : last)} cy={y((shown ?? end).real)} r="5" />}
          <text className="trend-label is-strong" x={x(last) + 12} y={y(end.real ?? 0)} dy={near ? (above ? '-0.5em' : '1.2em') : '0.32em'}>Real {percent(end.real)}</text>
          <text className="trend-label" x={x(last) + 12} y={y(end.plan)} dy={near ? (above ? '1.2em' : '-0.5em') : '0.32em'}>Plan {percent(end.plan)}</text>
        </svg>
        {shown && (
          <div className={`tooltip ${active > last / 2 ? 'is-left' : ''}`} style={{ '--x': `${x(active)}px` }}>
            <p>{monthYear(shown.month)}</p>
            <p><span className="key" /> <strong>{percent(shown.real)}</strong> real</p>
            <p><span className="key key-plan" /> <strong>{percent(shown.plan)}</strong> plan</p>
          </div>
        )}
        <p className="sr-only" aria-live="polite">{shown && `${monthYear(shown.month)}, real ${percent(shown.real)}, plan ${percent(shown.plan)}`}</p>
      </div>
      <details className="data-details">
        <summary>Ver los datos en tabla</summary>
        <div className="data-table-wrap">
          <table className="data-table">
            <caption className="sr-only">{label}</caption>
            <thead><tr><th scope="col">Mes</th><th scope="col">Real</th><th scope="col">Plan</th></tr></thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.month}><th scope="row">{monthYear(p.month)}</th><td>{percent(p.real)}</td><td>{percent(p.plan)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
