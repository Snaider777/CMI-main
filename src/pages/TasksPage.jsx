import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Dialog } from '../components/ui/Dialog';
import { EmptyState, Field, PageHeader } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { usePageTitle } from '../hooks/usePageTitle';
import { plural } from '../lib/format';
import { daysUntil, findNode, flatten } from '../lib/objectives';
import { useStore, useToast } from '../state/context';

function TaskForm({ onClose }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const form = useRef(null);
  const options = flatten(state.objectives);
  const [initial] = useState({ title: '', objectiveId: options[0]?.node.id ?? '', due: state.cutoff });
  const [values, setValues] = useState(initial);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const [errors, setErrors] = useState({});
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    const problems = {
      ...(values.title.trim() ? {} : { title: 'Escribe qué hay que hacer.' }),
      ...(values.objectiveId ? {} : { objectiveId: 'Elige a qué objetivo ayuda.' }),
      ...(values.due ? {} : { due: 'Elige una fecha.' }),
    };
    setErrors(problems);
    if (Object.keys(problems).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid]')?.focus());
      return;
    }
    const { node } = findNode(state.objectives, values.objectiveId);
    dispatch({ type: 'task/create', values: { ...values, title: values.title.trim(), owner: node.owner } });
    onClose();
    toast.show(`Se creó la tarea "${values.title.trim()}".`);
  }

  return (
    <Dialog title="Crear tarea" onClose={onClose} dirty={dirty}>
      <form ref={form} onSubmit={submit} noValidate className="form-grid">
        <Field label="Qué hay que hacer" error={errors.title} className="span-2">
          {(props) => <input {...props} className="input" data-autofocus value={values.title} onChange={set('title')} autoComplete="off" />}
        </Field>
        <Field label="Objetivo al que ayuda" hint="La tarea queda a cargo de su responsable" error={errors.objectiveId} className="span-2">
          {(props) => (
            <select {...props} className="input" value={values.objectiveId} onChange={set('objectiveId')}>
              {options.map(({ node }) => <option key={node.id} value={node.id}>{node.id} {node.name}</option>)}
            </select>
          )}
        </Field>
        <Field label="Fecha límite" error={errors.due}>
          {(props) => <input {...props} type="date" className="input" value={values.due} onChange={set('due')} />}
        </Field>
        <div className="dialog-actions span-2">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button">Crear tarea</button>
        </div>
      </form>
    </Dialog>
  );
}

const GROUPS = [
  { title: 'Vencidas', test: (days) => days < 0 },
  { title: 'En los próximos 14 días', test: (days) => days >= 0 && days <= 14 },
  { title: 'Más adelante', test: (days) => days > 14 },
];

export default function TasksPage({ done = false }) {
  const title = done ? 'Tareas terminadas' : 'Tareas en progreso';
  usePageTitle(title);
  const { state, can } = useStore();
  const [creating, setCreating] = useState(false);
  const tasks = state.tasks
    .filter((t) => Boolean(t.doneAt) === done)
    .sort((a, b) => (done ? b.doneAt.localeCompare(a.doneAt) : a.due.localeCompare(b.due)));
  // La fila marcada sale de la lista, así que el foco vuelve al título.
  const focusTitle = () => requestAnimationFrame(() => document.querySelector('main h1')?.focus());

  return (
    <>
      <PageHeader title={title} intro={plural(tasks.length, 'tarea', 'tareas')}>
        {!done && can('tareas') && state.objectives.length > 0 && (
          <button type="button" className="button" onClick={() => setCreating(true)}><Plus aria-hidden="true" /> Crear tarea</button>
        )}
      </PageHeader>
      {!tasks.length && (
        <EmptyState title={done ? 'Todavía no hay tareas terminadas' : 'No hay tareas pendientes'}>
          <Link to={done ? '/tareas/en-progreso' : '/tareas/terminadas'} className="text-link">{done ? 'Ver las que están en progreso' : 'Ver las terminadas'}</Link>
        </EmptyState>
      )}
      {done
        ? tasks.length > 0 && <div className="panel-block"><TaskList tasks={tasks} onToggled={focusTitle} /></div>
        : GROUPS.map((group) => {
            const own = tasks.filter((t) => group.test(daysUntil(t.due, state.cutoff)));
            return own.length > 0 && (
              <section key={group.title} className="panel-block">
                <div className="block-head"><h2>{group.title}</h2></div>
                <TaskList tasks={own} onToggled={focusTitle} />
              </section>
            );
          })}
      {creating && <TaskForm onClose={() => setCreating(false)} />}
    </>
  );
}
