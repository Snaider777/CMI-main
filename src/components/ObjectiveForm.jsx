import { useRef, useState } from 'react';
import { Dialog } from './ui/Dialog';
import { Field } from './ui';
import { PERIOD, UNITS } from '../data/seed';
import { PERSPECTIVES, findNode, isLeaf, possibleEffects } from '../lib/objectives';
import { parsePercent } from '../lib/validate';
import { useStore, useToast } from '../state/context';
import { previewId } from '../state/reducer';

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Escribe el nombre del objetivo.';
  if (!values.owner.trim()) errors.owner = 'Escribe qué unidad responde por él.';
  for (const key of ['weight', 'progress']) {
    if (parsePercent(values[key]) === null) errors[key] = 'Usa un número de 0 a 100.';
  }
  if (!values.start) errors.start = 'Elige la fecha de inicio.';
  if (!values.due) errors.due = 'Elige la fecha de cierre.';
  else if (values.start && values.due <= values.start) errors.due = 'El cierre tiene que ser posterior al inicio.';
  return errors;
}

/** Con el foco puesto, la rueda cambiaría el número en vez de mover el formulario. */
const leaveOnWheel = (event) => event.currentTarget.blur();

export function ObjectiveForm({ id, parentId, actor, onClose }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const form = useRef(null);
  const found = id ? findNode(state.objectives, id) : null;
  const node = found?.node;
  const parent = id ? found.parents.at(-1) : parentId ? findNode(state.objectives, parentId).node : null;
  const isRoot = !parent;
  const code = id ?? previewId(state, parentId);
  const editsProgress = !node || isLeaf(node);

  const [values, setValues] = useState(() => ({
    name: node?.name ?? '',
    owner: node?.owner ?? parent?.owner ?? '',
    target: node?.target ?? '',
    weight: String(node?.weight ?? 10),
    progress: String(node?.progress ?? 0),
    start: node?.start ?? parent?.start ?? PERIOD.start,
    due: node?.due ?? parent?.due ?? PERIOD.due,
    include: node?.include ?? true,
    perspective: node?.perspective ?? PERSPECTIVES[0].id,
    drives: node?.drives ?? [],
  }));
  const [initial] = useState(values);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    const next = { ...values, [key]: value };
    setValues(next);
    // Después del primer intento, el error se corrige mientras se escribe.
    if (tried) setErrors(validate(next));
  };

  const targets = possibleEffects(state.objectives, id, values.perspective);

  function submit(event) {
    event.preventDefault();
    const problems = validate(values);
    setErrors(problems);
    setTried(true);
    if (Object.keys(problems).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid]')?.focus());
      return;
    }
    const { perspective, drives, progress, ...rest } = values;
    const clean = {
      ...rest,
      name: values.name.trim(),
      owner: values.owner.trim(),
      target: values.target.trim(),
      weight: Number(values.weight),
      ...(editsProgress ? { progress: Number(progress) } : {}),
      ...(isRoot ? { perspective, drives: drives.filter((d) => targets.some((t) => t.id === d)) } : {}),
    };
    if (id) dispatch({ type: 'objective/edit', id, changes: clean, actor });
    else dispatch({ type: 'objective/create', parentId, values: clean, actor });
    onClose();
    toast.show(id ? `Se guardaron los cambios de ${code}.` : `Se creó ${code}, ${clean.name}.`);
  }

  return (
    <Dialog title={id ? `Editar el objetivo ${code}` : isRoot ? 'Crear objetivo' : `Crear subobjetivo de ${parent.id}`} onClose={onClose} dirty={dirty}>
      <form ref={form} onSubmit={submit} noValidate className="form-grid">
        {!id && (
          <p className="form-lead">
            Llevará el código <strong className="code">{code}</strong>
            {parent && `, dentro de ${parent.name}`}.
            {parent && isLeaf(parent) && ` El avance de ${parent.id} dejará de escribirse a mano y se calculará con sus subobjetivos.`}
          </p>
        )}
        <Field label="Nombre" error={errors.name} className="span-2">
          {(props) => <input {...props} className="input" data-autofocus value={values.name} onChange={set('name')} autoComplete="off" />}
        </Field>
        <Field label="Responsable" error={errors.owner} hint="Un cargo o una unidad, no una persona" className="span-2">
          {(props) => (
            <>
              <input {...props} className="input" list="unidades" value={values.owner} onChange={set('owner')} autoComplete="off" />
              <datalist id="unidades">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Meta" hint="Cómo se sabrá que se cumplió" className="span-2">
          {(props) => <input {...props} className="input" value={values.target} onChange={set('target')} autoComplete="off" />}
        </Field>
        <Field label="Inicio" error={errors.start}>
          {(props) => <input {...props} type="date" className="input" value={values.start} onChange={set('start')} />}
        </Field>
        <Field label="Cierre" error={errors.due}>
          {(props) => <input {...props} type="date" className="input" value={values.due} onChange={set('due')} />}
        </Field>
        <Field label="Peso" error={errors.weight} hint="Frente a los objetivos de su mismo nivel">
          {(props) => <input {...props} type="number" min="0" max="100" className="input" value={values.weight} onChange={set('weight')} onWheel={leaveOnWheel} />}
        </Field>
        {editsProgress ? (
          <Field label="Avance (%)" error={errors.progress}>
            {(props) => <input {...props} type="number" min="0" max="100" className="input" value={values.progress} onChange={set('progress')} onWheel={leaveOnWheel} />}
          </Field>
        ) : (
          <p className="field-note">El avance se calcula con sus subobjetivos incluidos.</p>
        )}
        {isRoot && (
          <>
            <Field label="Perspectiva" className="span-2">
              {(props) => (
                <select {...props} className="input" value={values.perspective} onChange={set('perspective')}>
                  {PERSPECTIVES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              )}
            </Field>
            {targets.length > 0 && (
              <fieldset className="check-list span-2">
                <legend>Al avanzar, impulsa a</legend>
                {targets.map((t) => (
                  <label key={t.id}>
                    <input
                      type="checkbox"
                      checked={values.drives.includes(t.id)}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          drives: event.target.checked ? [...current.drives, t.id] : current.drives.filter((d) => d !== t.id),
                        }))
                      }
                    />
                    <span><span className="code">{t.id}</span> {t.name}</span>
                  </label>
                ))}
              </fieldset>
            )}
          </>
        )}
        <label className="check span-2">
          <input type="checkbox" checked={values.include} onChange={set('include')} />
          <span>Incluir en el cálculo {isRoot ? 'del total institucional' : `del objetivo ${parent.id}`}</span>
        </label>
        <div className="dialog-actions span-2">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button">{id ? 'Guardar cambios' : 'Crear objetivo'}</button>
        </div>
      </form>
    </Dialog>
  );
}
