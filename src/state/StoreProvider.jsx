import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { seedState } from '../data/seed';
import { StoreContext } from './context';
import { reducer } from './reducer';
import { load, save } from './storage';

/** Si lo guardado no tiene la forma esperada se vuelve a los datos de demostración. */
function init() {
  const saved = load('datos', null);
  const valid = saved?.version === 1 && Array.isArray(saved.objectives) && Array.isArray(saved.users) && Array.isArray(saved.tasks);
  return valid ? saved : seedState();
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, init);
  const [userId, setUserId] = useState(() => load('sesion', null));

  useEffect(() => {
    save('datos', state);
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
      save('sesion', id);
      setUserId(id);
    },
    [state.users],
  );
  const signOut = useCallback(() => {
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
      signIn,
      signOut,
    }),
    [state, user, role, signIn, signOut],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
