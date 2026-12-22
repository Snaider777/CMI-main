import { useState } from 'react';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { ObjectiveForm } from '../components/ObjectiveForm';
import { findNode, flatten, removeNode } from '../lib/objectives';
import { useStore, useToast } from '../state/context';

/**
 * Crear, editar y eliminar comparten diálogos y avisos en la tabla y en el detalle.
 * Devuelve las acciones y los diálogos ya listos para dibujar.
 */
export function useObjectiveActions({ onDeleted, focusAfterDelete } = {}) {
  const { state, dispatch, actor } = useStore();
  const toast = useToast();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  function remove(id) {
    const { removed } = removeNode(state.objectives, id);
    const ids = new Set(flatten([removed.node]).map((r) => r.node.id));
    const tasks = state.tasks.filter((t) => ids.has(t.objectiveId));
    close();
    dispatch({ type: 'objective/delete', id });
    onDeleted?.();
    // Después de cerrar el diálogo, que devuelve el foco a un botón que ya no existe.
    requestAnimationFrame(() =>
      toast.show(`Se eliminó ${id}, ${removed.node.name}.`, {
        returnFocus: focusAfterDelete,
        action: {
          label: 'Deshacer',
          run: () => {
            dispatch({ type: 'objective/restore', removed, tasks });
            requestAnimationFrame(() => toast.show(`Se recuperó ${id}, ${removed.node.name}.`));
          },
        },
      }),
    );
  }

  const dialogs = (
    <>
      {dialog?.kind === 'form' && <ObjectiveForm {...dialog} actor={actor} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDelete
          node={findNode(state.objectives, dialog.id).node}
          tasks={state.tasks}
          onClose={close}
          onConfirm={() => remove(dialog.id)}
        />
      )}
    </>
  );

  return {
    dialogs,
    create: (parentId = null) => setDialog({ kind: 'form', parentId }),
    edit: (id) => setDialog({ kind: 'form', id }),
    askDelete: (id) => setDialog({ kind: 'delete', id }),
  };
}
