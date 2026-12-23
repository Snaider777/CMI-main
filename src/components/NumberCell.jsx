import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { parsePercent } from '../lib/validate';

/**
 * Orden de los campos de la columna al empezar a bajar con Enter. Si la tabla está ordenada por avance,
 * cada fila cambia de lugar al guardarse, y sin este recorrido Enter volvería a una fila ya escrita.
 */
let route = [];

/** Lleva el foco al campo siguiente de la columna, o al anterior, y dice si lo encontró. */
function moveFocus(input, step) {
  const column = input.closest('td').className;
  const cells = route.includes(input)
    ? route.filter((cell) => cell.isConnected)
    : [...input.closest('table').querySelectorAll(`td.${column} .number-cell input:not(:disabled)`)];
  const next = cells[cells.indexOf(input) + step];
  next?.focus();
  route = cells;
  return Boolean(next);
}

/**
 * Número editable en la celda. Salir del campo guarda, Enter guarda y baja a la fila siguiente,
 * con Mayúsculas sube, y Escape devuelve el valor anterior.
 */
export function NumberCell({ value, label, onCommit, onInvalid, disabled, suffix }) {
  const [draft, setDraft] = useState(null);
  const input = useRef(null);
  const fresh = useRef(false);
  const invalid = draft !== null && draft !== '' && parsePercent(draft) === null;

  // Si al guardar la tabla se reordena, mover la fila quita la selección y lo que se teclee se sumaría a lo anterior.
  useLayoutEffect(() => {
    if (fresh.current && document.activeElement === input.current) input.current.select();
    fresh.current = false;
  });

  const commit = () => {
    if (invalid) onInvalid(draft);
    else if (draft !== null && draft !== '' && parsePercent(draft) !== value) onCommit(parsePercent(draft));
    setDraft(null);
  };
  /** Aplica el cambio ya, para volver a seleccionar el número que quedó y no el que se escribió. */
  const settle = (change) => {
    flushSync(change);
    input.current?.select();
  };

  return (
    <span className="number-cell">
      <input
        ref={input}
        type="number"
        min="0"
        max="100"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        disabled={disabled}
        onFocus={(event) => {
          event.target.select();
          fresh.current = true;
          route = [];
        }}
        onPointerDown={() => { fresh.current = false; }}
        onChange={(event) => {
          fresh.current = false;
          setDraft(event.target.value);
        }}
        onBlur={commit}
        // Con el foco puesto, la rueda cambiaría el número en vez de mover la página.
        onWheel={(event) => event.currentTarget.blur()}
        onKeyDown={(event) => {
          fresh.current = false;
          if (event.key === 'Escape') settle(() => setDraft(null));
          if (event.key !== 'Enter') return;
          event.preventDefault();
          // Al mover el foco, la salida del campo es la que guarda. Llamar aquí a commit guardaría dos veces.
          if (invalid || !moveFocus(event.currentTarget, event.shiftKey ? -1 : 1)) settle(commit);
        }}
      />
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
