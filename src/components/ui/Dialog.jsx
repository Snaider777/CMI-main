import { useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Diálogo nativo. El navegador atrapa el foco y lo devuelve al botón que lo abrió.
 * Con dirty, un clic en el fondo no lo cierra y Escape pregunta antes de perder lo escrito.
 */
export function Dialog({ title, onClose, children, size = 'm', role, dirty = false }) {
  const ref = useRef(null);
  const keep = useRef(null);
  const before = useRef(null);
  const id = useId();
  const [wantsOut, setWantsOut] = useState(false);
  const asking = wantsOut && dirty;
  // Si se borra lo escrito ya no hay nada que perder. Sin esto la pregunta volvería sola con la siguiente letra.
  if (wantsOut && !dirty) setWantsOut(false);

  // En la fase de layout, para cerrar antes de salir del DOM y que el foco vuelva a su origen.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element.open) element.showModal();
    element.querySelector('[data-autofocus]')?.focus();
    return () => element.close();
  }, []);
  useLayoutEffect(() => {
    if (asking) keep.current.focus();
  }, [asking]);

  function stay() {
    setWantsOut(false);
    before.current?.focus();
  }
  function leave() {
    if (asking) stay();
    else if (dirty) {
      before.current = document.activeElement;
      setWantsOut(true);
    } else onClose();
  }

  return (
    <dialog
      ref={ref}
      role={role}
      className={`dialog dialog-${size}`}
      aria-labelledby={id}
      onKeyDown={(event) => {
        // Escape se atiende aquí porque, a la segunda vez seguida, Chrome cierra el diálogo aunque se cancele onCancel.
        if (event.key !== 'Escape') return;
        event.preventDefault();
        leave();
      }}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onClose={() => {
        if (ref.current && !ref.current.open) onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === ref.current && !dirty) onClose();
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
            <X aria-hidden="true" />
          </button>
        </header>
        {asking && (
          <div role="group" aria-labelledby={`${id}-ask`} className="notice tone-warn dialog-ask">
            <p id={`${id}-ask`}>¿Descartar lo que escribiste?</p>
            <button ref={keep} type="button" className="button button-quiet" onClick={stay}>Seguir editando</button>
            <button type="button" className="button button-danger" onClick={onClose}>Descartar</button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
