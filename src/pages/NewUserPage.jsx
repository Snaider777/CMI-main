import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field, PageHeader } from '../components/ui';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStore, useToast } from '../state/context';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(values, users) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Escribe el cargo o la unidad.';
  if (!values.email.trim()) errors.email = 'Escribe un correo.';
  else if (!EMAIL.test(values.email.trim())) errors.email = 'Falta algo en el correo. Un ejemplo es becas@ejemplo.edu';
  else if (users.some((u) => u.email.toLowerCase() === values.email.trim().toLowerCase())) errors.email = 'Ya hay una cuenta con ese correo.';
  return errors;
}

export default function NewUserPage() {
  usePageTitle('Crear nuevo usuario');
  const { state, dispatch, can } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useRef(null);
  const [values, setValues] = useState({ name: '', email: '', role: 'editor' });
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);

  if (!can('usuarios')) {
    return (
      <>
        <PageHeader title="Crear nuevo usuario" />
        <p className="notice tone-warn">Tu rol no puede crear cuentas. Entra como Dirección de Planificación, o pide el permiso en <Link to="/usuarios/roles">Roles y permisos</Link>.</p>
      </>
    );
  }

  // Después del primer intento, el error se corrige mientras se escribe.
  const set = (key) => (event) => {
    const next = { ...values, [key]: event.target.value };
    setValues(next);
    if (tried) setErrors(validate(next, state.users));
  };

  function submit(event) {
    event.preventDefault();
    const problems = validate(values, state.users);
    setTried(true);
    setErrors(problems);
    if (Object.keys(problems).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid]')?.focus());
      return;
    }
    dispatch({ type: 'user/create', values: { ...values, name: values.name.trim(), email: values.email.trim() } });
    toast.show(`Se creó la cuenta de ${values.name.trim()}.`);
    navigate('/usuarios/roles');
  }

  return (
    <>
      <PageHeader title="Crear nuevo usuario" intro="La cuenta sirve para entrar a esta demostración. No envía correos." />
      <form ref={form} onSubmit={submit} noValidate className="stack form-page">
        <Field label="Cargo o unidad" error={errors.name}>
          {(props) => <input {...props} className="input" value={values.name} onChange={set('name')} autoComplete="off" />}
        </Field>
        <Field label="Correo" error={errors.email}>
          {(props) => <input {...props} type="email" className="input" value={values.email} onChange={set('email')} autoComplete="off" />}
        </Field>
        <fieldset className="account-list">
          <legend>Rol</legend>
          {state.roles.map((role) => (
            <label key={role.id} className="account">
              <input type="radio" name="rol" value={role.id} checked={values.role === role.id} onChange={set('role')} />
              <span className="account-text"><span className="account-name">{role.name}</span><span className="account-role">{role.description}</span></span>
            </label>
          ))}
        </fieldset>
        <div><button type="submit" className="button">Crear usuario</button></div>
      </form>
    </>
  );
}
