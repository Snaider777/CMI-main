import { useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronRight, MessageSquareText, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';
import { TrendChart } from '../panel/TrendChart';
import { EmptyState, Field, Meter, PageHeader, StatusBadge } from '../ui';
import { TaskList } from '../TaskList';
import { useObjectiveActions } from '../../hooks/useObjectiveActions';
import { usePageTitle } from '../../hooks/usePageTitle';
import { date, dateTime, dueText, percent, plural, share as formatShare } from '../../lib/format';
import { contributions, daysUntil, findNode, flatten, isLeaf, plannedOf, progressOf, shareOf, statusOf } from '../../lib/objectives';
import { objectiveTrend } from '../../lib/trend';
import { useStore, useToast } from '../../state/context';
import NotFoundPage from '../../pages/NotFoundPage';

function Summary({ node, parents, tasks }) {
  const { state } = useStore();
  const root = parents[0] ?? node;
  const parent = parents.at(-1);
  const share = shareOf(state.objectives, node.id);
  const weighs = share ? `${parent ? `${formatShare(share.ofParent)} del objetivo ${parent.id}, ` : ''}${formatShare(share.ofTotal)} del total` : 'No cuenta para el total';
  const facts = [
    ['Responsable', node.owner],
    ['Meta', node.target || 'Sin definir'],
    ['Periodo', `${date(node.start)} a ${date(node.due)}`],
    ['Peso', weighs],
    ['Cuenta para el total', share ? 'Sí' : 'No'],
  ];
  const related = (list) =>
    list.length ? (
      <ul className="link-list">
        {list.map((o) => <li key={o.id}><Link to={`/objetivo/${o.id}`}><span className="code">{o.id}</span> {o.name}</Link></li>)}
      </ul>
    ) : (
      <p className="muted">Ninguno</p>
    );
  return (
    <div className="detail-grid">
      <div className="detail-main">
        {!parents.length && node.history?.length > 0 && (
          <section className="panel-block">
            <div className="block-head"><h2>Avance en el año</h2></div>
            <TrendChart points={objectiveTrend(node, state.cutoff)} label={`Avance del objetivo ${node.id} por mes, real y planificado`} />
          </section>
        )}
        <section className="panel-block">
          <div className="block-head"><h2>Tareas</h2></div>
          <TaskList tasks={tasks} showObjective={!isLeaf(node)} empty="Este objetivo no tiene tareas." />
          <Link to="/tareas/en-progreso" className="text-link">Ver todas las tareas</Link>
        </section>
      </div>
      <aside className="detail-side" aria-label="Datos del objetivo">
        <dl className="facts">
          {facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
        {!parents.length ? (
          <>
            <h2>Lo sostienen</h2>
            {related(state.objectives.filter((o) => o.drives?.includes(node.id)))}
            <h2>Impulsa a</h2>
            {related(state.objectives.filter((o) => node.drives?.includes(o.id)))}
          </>
        ) : (
          <>
            <h2>Aporta a</h2>
            {related([...parents].reverse().filter((p, i) => i === 0 || p === root))}
          </>
        )}
      </aside>
    </div>
  );
}

function SubObjectives({ node, onCreate, canCreate }) {
  const { state } = useStore();
  const parts = contributions(node.children ?? []);
  const button = canCreate && (
    <button type="button" className="button button-quiet" onClick={onCreate}><Plus aria-hidden="true" /> Crear subobjetivo</button>
  );
  if (!parts.length) {
    return (
      <EmptyState title="Este objetivo no tiene subobjetivos">
        <p>Su avance se escribe a mano. Si lo divides, se calculará con sus partes.</p>
        {button}
      </EmptyState>
    );
  }
  return (
    <section className="panel-block">
      <div className="block-head">
        <h2>Cómo se calcula el {percent(progressOf(node))}</h2>
        <p>Cada parte aporta su avance por lo que pesa entre las incluidas.</p>
      </div>
      <div className="data-table-wrap">
        <table className="data-table contribution-table">
          <caption className="sr-only">Aporte de cada subobjetivo al avance de {node.id}</caption>
          <thead>
            <tr><th scope="col">Subobjetivo</th><th scope="col">Avance</th><th scope="col">Pesa</th><th scope="col">Aporta, en puntos</th></tr>
          </thead>
          <tbody>
            {parts.map(({ node: child, progress, counts, share, points }) => (
              <tr key={child.id} className={counts ? '' : 'is-excluded'}>
                <th scope="row">
                  <Link to={`/objetivo/${child.id}`}><span className="code">{child.id}</span> {child.name}</Link>
                  <StatusBadge status={statusOf(child, state.cutoff)} />
                </th>
                <td>{percent(progress)}</td>
                <td>{counts ? percent(share) : 'No cuenta'}</td>
                <td>{counts ? points.toFixed(1) : '0'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope="row">Avance de {node.id}</th><td /><td>{parts.some((p) => p.counts) ? '100%' : ''}</td><td>{progressOf(node) === null ? '' : progressOf(node).toFixed(1)}</td></tr>
          </tfoot>
        </table>
      </div>
      {button}
    </section>
  );
}

const ACTIVITY_ICON = { avance: TrendingUp, nota: MessageSquareText, alta: Plus, cambio: Pencil, tarea: Check };

function Activity({ node, canWrite }) {
  const { state, dispatch, actor } = useStore();
  const toast = useToast();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const ids = new Set(flatten([node]).map((r) => r.node.id));
  const entries = state.activity.filter((a) => ids.has(a.objectiveId));

  function submit(event) {
    event.preventDefault();
    if (!text.trim()) {
      setError('Escribe la nota antes de guardarla.');
      return;
    }
    dispatch({ type: 'objective/note', id: node.id, actor, text: text.trim() });
    setText('');
    setError('');
    toast.show('Nota guardada.');
  }

  return (
    <div className="activity">
      {canWrite && (
        <form onSubmit={submit} noValidate className="note-form">
          <Field label="Agregar una nota" error={error}>
            {(props) => <textarea {...props} className="input" rows="2" value={text} onChange={(event) => setText(event.target.value)} />}
          </Field>
          <button type="submit" className="button">Guardar nota</button>
        </form>
      )}
      {entries.length ? (
        <ol className="timeline">
          {entries.map((a) => {
            const Icon = ACTIVITY_ICON[a.type] ?? Pencil;
            return (
              <li key={a.id}>
                <span className="timeline-icon" aria-hidden="true"><Icon /></span>
                <div>
                  <p>
                    {a.type === 'avance' ? <>El avance pasó de <strong>{percent(a.from)}</strong> a <strong>{percent(a.to)}</strong>.</> : a.text}
                    {a.objectiveId !== node.id && <> <Link to={`/objetivo/${a.objectiveId}`}>En {a.objectiveId}</Link></>}
                  </p>
                  <p className="timeline-meta">{a.actor}, <time dateTime={a.at}>{dateTime(a.at)}</time></p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState title="Todavía no hay actividad"><p>Los cambios de avance, fechas y responsable se anotan aquí solos.</p></EmptyState>
      )}
    </div>
  );
}

export default function ObjectiveDetail() {
  const { id } = useParams();
  const { state, can } = useStore();
  const navigate = useNavigate();
  const found = findNode(state.objectives, id);
  const parentId = found?.parents.at(-1)?.id;
  const actions = useObjectiveActions({
    onDeleted: () => navigate(parentId ? `/objetivo/${parentId}` : '/'),
    focusAfterDelete: () => document.querySelector('main h1'),
  });
  usePageTitle(found ? `${id} ${found.node.name}` : 'Objetivo no encontrado');
  if (!found) return <NotFoundPage title={`El objetivo ${id} no existe`} text="Pudo haberse eliminado, o el código del enlace está mal escrito." />;

  const { node, parents } = found;
  const progress = progressOf(node);
  const planned = plannedOf(node, state.cutoff);
  const status = statusOf(node, state.cutoff);
  const ids = new Set(flatten([node]).map((r) => r.node.id));
  const tasks = state.tasks.filter((t) => ids.has(t.objectiveId));
  const base = `/objetivo/${id}`;

  return (
    <>
      <nav aria-label="Ruta" className="breadcrumb">
        <ol>
          <li><Link to="/">Objetivos</Link></li>
          {parents.map((p) => (
            <li key={p.id}><ChevronRight aria-hidden="true" /><Link to={`/objetivo/${p.id}`}><span className="code">{p.id}</span> {p.name}</Link></li>
          ))}
        </ol>
      </nav>
      <PageHeader title={<><span className="code">{node.id}</span> {node.name}</>}>
        {can('editar') && (
          <button type="button" className="button button-quiet" onClick={() => actions.edit(id)}><Pencil aria-hidden="true" /> Editar</button>
        )}
        {can('eliminar') && (
          <button type="button" className="button button-quiet is-danger" onClick={() => actions.askDelete(id)}><Trash2 aria-hidden="true" /> Eliminar</button>
        )}
      </PageHeader>

      <section className="detail-progress" aria-label="Avance">
        <p className="total-number">{percent(progress)}</p>
        <div>
          <p className="detail-status"><StatusBadge status={status} /> <span>{dueText(daysUntil(node.due, state.cutoff))}</span></p>
          <Meter value={progress} planned={planned} tone={status.tone} className="meter-l" />
          <p className="muted">El plan pedía {percent(planned)} al {date(state.cutoff)}</p>
        </div>
      </section>

      <nav aria-label="Secciones del objetivo" className="tabs">
        <NavLink to={base} end>Resumen</NavLink>
        <NavLink to={`${base}/sub-objetivos`}>Subobjetivos <span className="tab-count">{node.children?.length ?? 0}</span></NavLink>
        <NavLink to={`${base}/actividad`}>Actividad</NavLink>
      </nav>

      <Routes>
        <Route index element={<Summary node={node} parents={parents} tasks={tasks} />} />
        <Route path="sub-objetivos" element={<SubObjectives node={node} canCreate={can('crear')} onCreate={() => actions.create(id)} />} />
        <Route path="actividad" element={<Activity key={id} node={node} canWrite={can('editar')} />} />
        <Route path="*" element={<NotFoundPage title="Esa sección no existe" text={`El objetivo ${id} tiene resumen, ${plural(node.children?.length ?? 0, 'subobjetivo', 'subobjetivos')} y actividad.`} nested />} />
      </Routes>
      {actions.dialogs}
    </>
  );
}
