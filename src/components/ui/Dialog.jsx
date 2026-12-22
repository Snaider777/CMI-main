import { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Diálogo nativo. El navegador atrapa el foco y lo devuelve al botón que lo abrió. */
export function Dialog({ title, onClose, children, size = 'm', role }) {
  const ref = useRef(null);
  const id = useId();
  // En la fase de layout, para cerrar antes de salir del DOM y que el foco vuelva a su origen.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element.open) element.showModal();
    element.querySelector('[data-autofocus]')?.focus();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={ref}
      role={role}
      className={`dialog dialog-${size}`}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
