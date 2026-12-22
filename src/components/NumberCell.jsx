import { useState } from 'react';

/** Número editable en la celda. Enter o salir del campo guarda, Escape devuelve el valor anterior. */
export function NumberCell({ value, label, onCommit, disabled, suffix }) {
  const [draft, setDraft] = useState(null);
  const commit = () => {
    if (draft !== null && draft !== '' && Number(draft) !== value) onCommit(Number(draft));
    setDraft(null);
  };
  return (
    <span className="number-cell">
      <input
        type="number"
        min="0"
        max="100"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        disabled={disabled}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') setDraft(null);
        }}
      />
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
