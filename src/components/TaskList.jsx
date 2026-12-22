import { Link } from 'react-router-dom';
import { date, dueText } from '../lib/format';
import { daysUntil, findNode } from '../lib/objectives';
import { useStore, useToast } from '../state/context';

/** Lista de tareas con su casilla. Marcarla la termina, desmarcarla la reabre. */
export function TaskList({ tasks, showObjective = true, empty, onToggled }) {
  const { state, dispatch, actor, can } = useStore();
  const toast = useToast();
  if (!tasks.length) return <p className="muted">{empty}</p>;

  function toggle(task) {
    dispatch({ type: 'task/toggle', id: task.id, actor });
    onToggled?.(task);
    toast.show(task.doneAt ? `Se reabrió "${task.title}".` : `Terminaste "${task.title}".`);
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => {
        const objective = findNode(state.objectives, task.objectiveId)?.node;
        const days = daysUntil(task.due, state.cutoff);
        const late = !task.doneAt && days < 0;
        return (
          <li key={task.id} className={task.doneAt ? 'is-done' : ''}>
            <label className="check-target">
              <input type="checkbox" checked={Boolean(task.doneAt)} disabled={!can('tareas')} onChange={() => toggle(task)} aria-label={`${task.title}, terminada`} />
            </label>
            <div className="task-text">
              <p className="task-title">{task.title}</p>
              <p className="task-meta">
                {task.owner}
                {showObjective && objective && <> <Link to={`/objetivo/${objective.id}`}><span className="code">{objective.id}</span> {objective.name}</Link></>}
              </p>
            </div>
            <p className={`task-due ${late ? 'is-late' : ''}`}>
              {task.doneAt ? <span>Terminada el <time dateTime={task.doneAt}>{date(task.doneAt)}</time></span> : <><time dateTime={task.due}>{date(task.due)}</time><span>{dueText(days)}</span></>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
