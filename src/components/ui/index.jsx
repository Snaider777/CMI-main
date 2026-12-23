import { useId } from 'react';
import { CheckCircle2, CircleAlert, CircleDashed, ClockAlert, TrendingUp, TriangleAlert } from 'lucide-react';

const STATUS_ICON = { cumplido: CheckCircle2, ruta: TrendingUp, riesgo: TriangleAlert, atrasado: ClockAlert, nada: CircleDashed };

export function StatusBadge({ status }) {
  const Icon = STATUS_ICON[status.id];
  return (
    <span className={`status tone-${status.tone}`}>
      <Icon aria-hidden="true" />
      {status.label}
    </span>
  );
}

/** Barra de avance con la marca de lo planificado. El dato siempre va escrito al lado. */
export function Meter({ value, planned, tone = 'brand', className = '' }) {
  return (
    <span className={`meter tone-${tone} ${className}`} aria-hidden="true">
      <span className="meter-track">
        <span className="meter-fill" style={{ '--value': `${value ?? 0}%` }} />
      </span>
      {planned !== undefined && planned !== null && <span className="meter-plan" style={{ '--plan': `${planned}%` }} />}
    </span>
  );
}

/** Con announce el error se lee en voz alta al aparecer. Hace falta donde el foco no vuelve al campo. */
export function Field({ label, hint, error, announce = false, children, className = '' }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
      {error && (
        <p id={errorId} role={announce ? 'alert' : undefined} className="field-error">
          <CircleAlert aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}

export function Segmented({ label, options, value, onChange, name }) {
  return (
    <fieldset className="segmented">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
          <span>
            {option.icon}
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function PageHeader({ title, intro, children }) {
  return (
    <header className="page-head">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children}
    </div>
  );
}
