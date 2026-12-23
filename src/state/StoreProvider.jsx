import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { seedState } from '../data/seed';
import { StoreContext } from './context';
import { historyReducer, withHistory } from './history';
import { load, save } from './storage';

/** Si lo guardado no tiene la forma esperada se vuelve a los datos de demostración. */
function init() {
  const saved = load('datos', null);
  const valid = saved?.version === 1 && Array.isArray(saved.objectives) && Array.isArray(saved.users) && Array.isArray(saved.tasks);
  return valid ? saved : seedState();
}

export function StoreProvider({ children }) {
  const [history, dispatch] = useReducer(historyReducer, null, () => withHistory(init()));
  const state = history.present;
  const [saved, setSaved] = useState(true);
  const [userId, setUserId] = useState(() => load('sesion', null));

  useEffect(() => {
    setSaved(save('datos', state));
  }, [state]);

  const user = state.users.find((u) => u.id === userId && u.active) ?? null;
  const role = state.roles.find((r) => r.id === user?.role) ?? null;

  /** Entrada de demostración. No hay servidor ni contraseña, solo se elige una cuenta. */
  const signIn = useCallback(
    async (id) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const account = state.users.find((u) => u.id === id);
      if (!account) throw new Error('Elige una cuenta para entrar.');
      if (!account.active) throw new Error(`La cuenta de ${account.name} está desactivada. Elige otra.`);
      // Los cambios de una cuenta no los puede deshacer otra.
      dispatch({ type: 'history/clear' });
      save('sesion', id);
      setUserId(id);
    },
    [state.users],
  );
  const signOut = useCallback(() => {
    dispatch({ type: 'history/clear' });
    save('sesion', null);
    setUserId(null);
  }, []);

  const value = useMemo(
    () => ({
      state,
      user,
      role,
      actor: user?.name ?? 'Demostración',
      can: (permission) => Boolean(role?.permissions.includes(permission)),
      dispatch,
      saved,
      /** Qué se desharía, por ejemplo "la eliminación de 5.2". Vacío si no hay nada. */
      undoable: history.past[0]?.label ?? '',
      undo: () => dispatch({ type: 'undo' }),
      signIn,
      signOut,
    }),
    [state, history.past, saved, user, role, signIn, signOut],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
