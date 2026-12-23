import { useState } from 'react';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { ObjectiveForm } from '../components/ObjectiveForm';
import { findNode } from '../lib/objectives';
import { useStore, useToast } from '../state/context';

/**
 * Crear, editar y eliminar comparten diálogos y avisos en la tabla y en el detalle.
 * Devuelve las acciones y los diálogos ya listos para dibujar.
 */
export function useObjectiveActions({ onDeleted, focusAfterDelete } = {}) {
  const { state, dispatch, actor, undo } = useStore();
  const toast = useToast();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  function remove(id) {
    const { name } = findNode(state.objectives, id).node;
    close();
    dispatch({ type: 'objective/delete', id });
    onDeleted?.();
    // Después de cerrar el diálogo, que devuelve el foco a un botón que ya no existe.
    requestAnimationFrame(() =>
      toast.show(`Se eliminó ${id}, ${name}.`, {
        returnFocus: focusAfterDelete,
        action: {
          label: 'Deshacer',
          run: () => {
            undo();
            requestAnimationFrame(() => toast.show(`Se recuperó ${id}, ${name}.`));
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
