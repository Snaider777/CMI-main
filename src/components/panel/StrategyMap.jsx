import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PERSPECTIVES, causalChain, plannedOf, progressOf, statusOf } from '../../lib/objectives';
import { percent } from '../../lib/format';
import { Meter, StatusBadge } from '../ui';

/** Reparte las salidas y llegadas a lo ancho de cada tarjeta para que las líneas no se encimen. */
function buildEdges(objectives, boxes) {
  const pairs = objectives.flatMap((from) =>
    (from.drives ?? []).filter((to) => boxes[to] && boxes[from.id]).map((to) => ({ from: from.id, to })),
  );
  const middle = (id) => boxes[id].x + boxes[id].width / 2;
  const area = (id) => objectives.find((o) => o.id === id).perspective;
  const sideways = pairs.filter((p) => area(p.from) === area(p.to));
  const upward = pairs.filter((p) => !sideways.includes(p));
  const port = (id, others, other) => {
    const sorted = [...others].sort((a, b) => middle(a) - middle(b));
    return boxes[id].x + (boxes[id].width * (sorted.indexOf(other) + 1)) / (sorted.length + 1);
  };
  // Dentro de una misma perspectiva la línea va de lado a lado, por el espacio entre las dos tarjetas.
  const flat = sideways.map(({ from, to }) => {
    const left = middle(from) > middle(to);
    const x1 = left ? boxes[from].x : boxes[from].x + boxes[from].width;
    const x2 = left ? boxes[to].x + boxes[to].width + 7 : boxes[to].x - 7;
    const y = boxes[to].y + Math.min(boxes[from].height, boxes[to].height) / 2;
    const back = left ? -7 : 7;
    return { id: `${from}-${to}`, from, to, path: `M${x1} ${y}H${x2}`, tip: `M${x2} ${y - 5}L${x2 + back} ${y}L${x2} ${y + 5}Z` };
  });
  const curves = upward.map(({ from, to }) => {
    const x1 = port(from, upward.filter((p) => p.from === from).map((p) => p.to), to);
    const x2 = port(to, upward.filter((p) => p.to === to).map((p) => p.from), from);
    const y1 = boxes[from].y;
    const y2 = boxes[to].y + boxes[to].height + 7;
    const bend = Math.max(28, (y1 - y2) * 0.55);
    return { id: `${from}-${to}`, from, to, path: `M${x1} ${y1}C${x1} ${y1 - bend} ${x2} ${y2 + bend} ${x2} ${y2}`, tip: `M${x2 - 5} ${y2 + 1}L${x2} ${y2 - 7}L${x2 + 5} ${y2 + 1}Z` };
  });
  return [...flat, ...curves];
}

const names = (ids, objectives) => objectives.filter((o) => ids.includes(o.id));

function Relations({ title, items, onSelect }) {
  return (
    <div className="relation">
      <h4>{title}</h4>
      {items.length ? (
        <ul>
          {items.map((o) => (
            <li key={o.id}>
              <button type="button" className="chip" onClick={() => onSelect(o.id)}>
                <span className="code">{o.id}</span> {o.name}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Ninguno</p>
      )}
    </div>
  );
}

export function StrategyMap({ objectives, cutoff, selected, start, onSelect }) {
  const canvas = useRef(null);
  const cards = useRef(new Map());
  const detail = useRef(null);
  const [layout, setLayout] = useState({ width: 0, height: 0, boxes: {} });
  const [hovered, setHovered] = useState(null);

  const measure = useCallback(() => {
    const base = canvas.current?.getBoundingClientRect();
    if (!base) return;
    const boxes = {};
    for (const [id, element] of cards.current) {
      const box = element.getBoundingClientRect();
      boxes[id] = { x: box.left - base.left, y: box.top - base.top, width: box.width, height: box.height };
    }
    setLayout({ width: base.width, height: base.height, boxes });
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas.current);
    for (const element of cards.current.values()) observer.observe(element);
    return () => observer.disconnect();
  }, [measure, objectives]);

  const edges = useMemo(() => buildEdges(objectives, layout.boxes), [objectives, layout]);
  const focus = objectives.some((o) => o.id === hovered) ? hovered : selected;
  const chain = useMemo(() => (focus ? causalChain(objectives, focus) : null), [objectives, focus]);
  const inside = (set, id) => id === focus || set.has(id);
  const isLit = (id) => !chain || inside(chain.causes, id) || chain.effects.has(id);
  const edgeLit = ({ from, to }) =>
    !chain || (inside(chain.causes, from) && inside(chain.causes, to)) || (inside(chain.effects, from) && inside(chain.effects, to));
  const current = objectives.find((o) => o.id === selected);
  /** El botón que se tocó desaparece al cambiar de objetivo, así que el foco pasa a sus relaciones. */
  const follow = (id) => {
    onSelect(id);
    requestAnimationFrame(() => detail.current?.focus({ preventScroll: true }));
  };
  const causesOf = (id) => objectives.filter((o) => o.drives?.includes(id)).map((o) => o.id);

  return (
    <>
      <div className="map-scroll">
        <div className={`map ${chain ? 'has-focus' : ''}`} ref={canvas} onPointerLeave={() => setHovered(null)}>
          <svg className="map-lines" width={layout.width} height={layout.height} aria-hidden="true" focusable="false">
            {edges.map((edge) => (
              <g key={edge.id} className={edgeLit(edge) ? 'is-lit' : ''} style={{ '--row': PERSPECTIVES.length - 1 - PERSPECTIVES.findIndex((p) => p.id === objectives.find((o) => o.id === edge.from).perspective) }}>
                <path className="map-line" d={edge.path} pathLength="1" />
                <path className="map-tip" d={edge.tip} />
              </g>
            ))}
          </svg>
          {PERSPECTIVES.map((perspective) => (
            <section key={perspective.id} className="map-row" aria-label={perspective.name}>
              <header>
                <h3>{perspective.name}</h3>
                <p>{perspective.question}</p>
              </header>
              <div className="map-nodes">
                {objectives.filter((o) => o.perspective === perspective.id).map((o) => {
                  const status = statusOf(o, cutoff);
                  const progress = progressOf(o);
                  const up = names(o.drives ?? [], objectives).map((x) => x.id);
                  const down = causesOf(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      ref={(element) => {
                        if (element) cards.current.set(o.id, element);
                        else cards.current.delete(o.id);
                      }}
                      className={`map-node tone-${status.tone} ${isLit(o.id) ? 'is-lit' : ''}`}
                      aria-pressed={selected === o.id}
                      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(o.id)}
                      onFocus={() => setHovered(o.id)}
                      onBlur={() => setHovered(null)}
                      onClick={() => onSelect(o.id)}
                    >
                      <span className="map-name"><span className="code">{o.id}</span> {o.name}</span>
                      <span className="map-data">
                        <strong>{percent(progress)}</strong>
                        <StatusBadge status={status} />
                      </span>
                      <Meter value={progress} planned={plannedOf(o, cutoff)} tone={status.tone} />
                      <span className="sr-only">
                        {`. ${down.length ? `Lo sostienen ${down.join(' y ')}` : 'No depende de otro objetivo'}. ${up.length ? `Impulsa a ${up.join(' y ')}` : 'Es un resultado final'}.`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      {current && (
        <section ref={detail} tabIndex={-1} className="map-detail" aria-label={`Relaciones del objetivo ${current.id}`}>
          <div>
            <h3><span className="code">{current.id}</span> {current.name}</h3>
            <p>{current.target}</p>
            <Link to={`/objetivo/${current.id}`} className="text-link">Abrir objetivo <ArrowRight aria-hidden="true" /></Link>
          </div>
          <Relations title="Lo sostienen" items={names(causesOf(current.id), objectives)} onSelect={follow} />
          <Relations title="Impulsa a" items={names(current.drives ?? [], objectives)} onSelect={follow} />
        </section>
      )}
      {!current && start && (
        <p className="map-start">
          De los objetivos {start.status.id === 'atrasado' ? 'atrasados' : 'en riesgo'}, el {start.node.id} es el que alcanza a más objetivos.{' '}
          <button type="button" className="chip" onClick={() => follow(start.node.id)}>Ver su cadena</button>
        </p>
      )}
    </>
  );
}

/** Las mismas relaciones del mapa, en tabla. Es la vista inicial en pantallas angostas. */
export function StrategyList({ objectives, cutoff }) {
  const links = (ids) =>
    ids.length
      ? names(ids, objectives).map((o) => <Link key={o.id} to={`/objetivo/${o.id}`}><span className="code">{o.id}</span> {o.name}</Link>)
      : <span className="muted">Ninguno</span>;
  return (
    <div className="data-table-wrap">
      <table className="data-table strategy-table" role="table">
        <caption className="sr-only">Objetivos por perspectiva con lo que los sostiene y lo que impulsan</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Objetivo</th>
            <th role="columnheader" scope="col">Avance</th>
            <th role="columnheader" scope="col">Lo sostienen</th>
            <th role="columnheader" scope="col">Impulsa a</th>
          </tr>
        </thead>
        {PERSPECTIVES.map((perspective) => (
          <tbody key={perspective.id} role="rowgroup">
            <tr role="row" className="group-row"><th role="rowheader" scope="colgroup" colSpan={4}>{perspective.name}</th></tr>
            {objectives.filter((o) => o.perspective === perspective.id).map((o) => (
              <tr key={o.id} role="row">
                <td role="cell"><Link to={`/objetivo/${o.id}`} className="strong-link"><span className="code">{o.id}</span> {o.name}</Link></td>
                <td role="cell" className="cell-progress">{percent(progressOf(o))} <StatusBadge status={statusOf(o, cutoff)} /></td>
                <td role="cell" className="cell-links"><span className="cell-label">Lo sostienen</span><div>{links(objectives.filter((x) => x.drives?.includes(o.id)).map((x) => x.id))}</div></td>
                <td role="cell" className="cell-links"><span className="cell-label">Impulsa a</span><div>{links(o.drives ?? [])}</div></td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
