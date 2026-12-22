import { Dialog } from './ui/Dialog';
import { flatten } from '../lib/objectives';
import { plural } from '../lib/format';

export function ConfirmDelete({ node, tasks, onClose, onConfirm }) {
  const inside = flatten([node]);
  const children = inside.length - 1;
  const linked = tasks.filter((t) => inside.some((r) => r.node.id === t.objectiveId)).length;
  const extras = [
    children && plural(children, 'sub objetivo', 'sub objetivos'),
    linked && plural(linked, 'tarea', 'tareas'),
  ].filter(Boolean);
  return (
    <Dialog title={`Eliminar el objetivo ${node.id}`} onClose={onClose} size="s" role="alertdialog">
      <p>
        <strong>{node.name}</strong>
        {extras.length ? `, junto con ${extras.join(' y ')}.` : '.'} El total se vuelve a calcular. Podrás deshacerlo enseguida.
      </p>
      <div className="dialog-actions">
        <button type="button" className="button button-quiet" data-autofocus onClick={onClose}>Cancelar</button>
        <button type="button" className="button button-danger" onClick={onConfirm}>Eliminar</button>
      </div>
    </Dialog>
  );
}
