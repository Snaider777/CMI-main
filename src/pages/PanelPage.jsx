import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Waypoints } from 'lucide-react';
import { StrategyList, StrategyMap } from '../components/panel/StrategyMap';
import { TrendChart } from '../components/panel/TrendChart';
import { EmptyState, Meter, PageHeader, Segmented, StatusBadge } from '../components/ui';
import { usePageTitle } from '../hooks/usePageTitle';
import { date, percent } from '../lib/format';
import { PERSPECTIVES, STATUS_RULE, bestStart, classify, leafImpact, plannedTotal, totalOf } from '../lib/objectives';
import { totalTrend } from '../lib/trend';
import { useStore } from '../state/context';

export default function PanelPage() {
  usePageTitle('Panel');
  const { state } = useStore();
  const { objectives, cutoff } = state;
  const [view, setView] = useState(() => (window.matchMedia('(min-width: 62rem)').matches ? 'mapa' : 'lista'));
  const [picked, setPicked] = useState(null);
  const selected = objectives.some((o) => o.id === picked) ? picked : null;
  const start = useMemo(() => bestStart(objectives, cutoff), [objectives, cutoff]);
  const trend = useMemo(() => totalTrend(objectives, cutoff), [objectives, cutoff]);
  const urgent = useMemo(
    () => leafImpact(objectives, cutoff).filter((l) => l.lost >= 0.05).sort((a, b) => b.lost - a.lost).slice(0, 5),
    [objectives, cutoff],
  );

  if (!objectives.length) {
    return (
      <>
        <PageHeader title="Panel" />
        <EmptyState title="Todavía no hay objetivos"><Link to="/" className="button">Ir a crear el primero</Link></EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Panel" intro={`Por dónde empezar y cómo se empujan los objetivos entre sí, con datos al ${date(cutoff)}`} />

      <section className="panel-block" aria-labelledby="atender-titulo">
        <div className="block-head">
          <h2 id="atender-titulo">Qué atender primero</h2>
          <p>Los atrasos que más puntos le quitan hoy al total, según su peso.</p>
        </div>
        {urgent.length ? (
          <ol className="urgent-list">
            {urgent.map(({ node, gap, lost }) => (
              <li key={node.id}>
                <span className="code">{node.id}</span>
                <div>
                  <Link to={`/objetivo/${node.id}`}>{node.name}</Link>
                  <p>{node.owner}, va {Math.round(gap)} puntos detrás de su plan</p>
                </div>
                <p className="urgent-points"><strong>{lost.toFixed(1)}</strong> puntos del total</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">Ningún objetivo va detrás de su plan.</p>
        )}
      </section>

      <section className="panel-block" aria-labelledby="mapa-titulo">
        <div className="block-head">
          <h2 id="mapa-titulo">Mapa estratégico</h2>
          <p>Se lee de abajo hacia arriba. Cada línea va de una causa a su efecto.</p>
          <Segmented
            label="Forma de ver las relaciones"
            name="vista"
            value={view}
            onChange={setView}
            options={[
              { value: 'mapa', label: 'Mapa', icon: <Waypoints aria-hidden="true" /> },
              { value: 'lista', label: 'Lista', icon: <List aria-hidden="true" /> },
            ]}
          />
        </div>
        {view === 'mapa' ? (
          <StrategyMap objectives={objectives} cutoff={cutoff} selected={selected} start={start} onSelect={(id) => setPicked(id === picked ? null : id)} />
        ) : (
          <StrategyList objectives={objectives} cutoff={cutoff} />
        )}
      </section>

      <div className="panel-columns">
        <section className="panel-block" aria-labelledby="perspectivas-titulo">
          <div className="block-head">
            <h2 id="perspectivas-titulo">Avance por perspectiva</h2>
            <p><span className="plan-key" aria-hidden="true" /> La marca es lo planificado a la fecha</p>
            <p>{STATUS_RULE}</p>
          </div>
          <ul className="perspective-list">
            {PERSPECTIVES.map((p) => {
              const own = objectives.filter((o) => o.perspective === p.id);
              const progress = totalOf(own);
              const planned = plannedTotal(own, cutoff);
              const status = classify(progress, planned);
              return (
                <li key={p.id}>
                  <Link to={`/?perspectiva=${p.id}`}>{p.name}</Link>
                  <StatusBadge status={status} />
                  <Meter value={progress} planned={planned} tone={status.tone} className="meter-l" />
                  <p><strong>{percent(progress)}</strong> <span>de avance, el plan pedía {percent(planned)}</span></p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel-block" aria-labelledby="tendencia-titulo">
          <div className="block-head">
            <h2 id="tendencia-titulo">Avance institucional en el año</h2>
          </div>
          <TrendChart points={trend} label="Avance institucional por mes, real y planificado" />
        </section>
      </div>
    </>
  );
}
