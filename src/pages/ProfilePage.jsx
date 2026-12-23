import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { Field, PageHeader, StatusBadge } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { PERMISSIONS } from '../data/seed';
import { usePageTitle } from '../hooks/usePageTitle';
import { initials, percent } from '../lib/format';
import { flatten, gapOf, progressOf, statusOf } from '../lib/objectives';
import { useStore, useToast } from '../state/context';

export default function ProfilePage() {
  usePageTitle('Mi perfil');
  const { state, user, role, dispatch } = useStore();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  // Primero lo que va más lejos de su plan.
  const mine = flatten(state.objectives)
    .filter((r) => r.node.owner === user.name)
    .sort((a, b) => gapOf(b.node, state.cutoff) - gapOf(a.node, state.cutoff));
  const tasks = state.tasks.filter((t) => t.owner === user.name && !t.doneAt);

  function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Escribe el cargo o la unidad.');
      return;
    }
    setError('');
    dispatch({ type: 'user/update', id: user.id, changes: { name: name.trim() } });
    toast.show('Se guardó tu perfil.');
  }

  return (
    <>
      <PageHeader title="Mi perfil" />
      <div className="detail-grid profile-grid">
        <div className="detail-main">
          <section className="panel-block">
            <div className="block-head"><h2>Objetivos a tu cargo</h2></div>
            {mine.length ? (
              <ul className="own-list">
                {mine.map(({ node }) => (
                  <li key={node.id}><Link to={`/objetivo/${node.id}`}><span className="code">{node.id}</span> {node.name}</Link> <span className="own-state"><StatusBadge status={statusOf(node, state.cutoff)} /> <span className="own-percent">{percent(progressOf(node))}</span></span></li>
                ))}
              </ul>
            ) : (
              <p className="muted">Ningún objetivo tiene a {user.name} como responsable.</p>
            )}
          </section>
          <section className="panel-block">
            <div className="block-head"><h2>Tus tareas pendientes</h2></div>
            <TaskList tasks={tasks} empty="No tienes tareas pendientes." />
          </section>
        </div>
        <aside className="detail-side" aria-label="Datos de la cuenta">
          <span className="avatar avatar-l" aria-hidden="true">{initials(user.name)}</span>
          <form onSubmit={submit} noValidate className="stack">
            <Field label="Cargo o unidad" error={error}>
              {(props) => <input {...props} className="input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" />}
            </Field>
            <button type="submit" className="button button-quiet">Guardar</button>
          </form>
          <dl className="facts">
            <div><dt>Correo</dt><dd>{user.email}</dd></div>
            <div><dt>Rol</dt><dd>{role.name}</dd></div>
          </dl>
          <h2>Lo que puedes hacer</h2>
          <ul className="can-list">
            {PERMISSIONS.map((p) => {
              const has = role.permissions.includes(p.id);
              return (
                <li key={p.id} className={has ? '' : 'is-off'}>
                  {has ? <Check aria-hidden="true" /> : <Minus aria-hidden="true" />}
                  {p.label}<span className="sr-only">{has ? ', permitido' : ', no permitido'}</span>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </>
  );
}
