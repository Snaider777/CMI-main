import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import { ToastContext } from './context';

const LIFE = 6000;

/**
 * Avisos cortos. Los que traen una acción, como deshacer, no se cierran solos,
 * porque quien usa teclado o lector de pantalla necesita tiempo para llegar.
 */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const action = useRef(null);
  const show = useCallback((message, options = {}) => setToast({ key: Date.now(), message, ...options }), []);
  const close = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return undefined;
    if (toast.action) {
      action.current?.focus();
      return undefined;
    }
    const timer = setTimeout(close, LIFE);
    return () => clearTimeout(timer);
  }, [toast, close]);

  const finish = (run) => {
    const back = toast.returnFocus;
    run?.();
    close();
    requestAnimationFrame(() => back?.()?.focus());
  };

  const value = useMemo(() => ({ show, close }), [show, close]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div key={toast.key} className="toast">
            <p>{toast.message}</p>
            {toast.action && (
              <button ref={action} type="button" className="toast-action" onClick={() => finish(toast.action.run)}>
                <Undo2 aria-hidden="true" />
                {toast.action.label}
              </button>
            )}
            <button type="button" className="toast-close" onClick={() => finish()} aria-label="Cerrar aviso">
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
