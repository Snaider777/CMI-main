import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { CircleAlert, LogIn } from 'lucide-react';
import { ContributionStrip } from '../components/ContributionStrip';
import { usePageTitle } from '../hooks/usePageTitle';
import { date, initials, percent } from '../lib/format';
import { totalOf } from '../lib/objectives';
import { useStore } from '../state/context';
import logo from '../img/logo-uso.webp';

export default function LoginPage() {
  usePageTitle('Entrar');
  const { state, user, signIn } = useStore();
  const from = useLocation().state?.from ?? '/';
  const [selected, setSelected] = useState(state.users[0]?.id);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const alert = useRef(null);

  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);

  if (user) return <Navigate to={from} replace />;

  async function submit(event) {
    event.preventDefault();
    setStatus('loading');
    setError('');
    try {
      await signIn(selected);
    } catch (reason) {
      setError(reason.message);
      setStatus('idle');
    }
  }

  return (
    <main className="login">
      <section className="login-brand" aria-hidden="true">
        <p>
          <strong>{percent(totalOf(state.objectives))}</strong>
          del plan 2026 al {date(state.cutoff)}
        </p>
        <ContributionStrip objectives={state.objectives} cutoff={state.cutoff} tall />
      </section>
      <section className="login-form">
        <img src={logo} alt="Universidad de Sonsonate" width="62" height="72" />
        <h1>Cuadro de{'\u00a0'}mando institucional</h1>
        <p className="login-intro">
          Esto es una demostración con datos inventados. No pide contraseña, elige una cuenta para ver qué puede hacer cada rol.
        </p>
        {error && (
          <p ref={alert} tabIndex={-1} role="alert" className="notice tone-danger">
            <CircleAlert aria-hidden="true" /> {error}
          </p>
        )}
        <form onSubmit={submit}>
          <fieldset className="account-list">
            <legend>Cuenta de demostración</legend>
            {state.users.map((account) => (
              <label key={account.id} className="account">
                <input type="radio" name="cuenta" value={account.id} checked={selected === account.id} onChange={() => setSelected(account.id)} />
                <span className="avatar" aria-hidden="true">{initials(account.name)}</span>
                <span className="account-text">
                  <span className="account-name">{account.name}</span>
                  <span className="account-role">
                    {state.roles.find((r) => r.id === account.role)?.name}
                    {!account.active && ', desactivada'}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <button type="submit" className="button button-wide" disabled={status === 'loading'}>
            <LogIn aria-hidden="true" />
            {status === 'loading' ? 'Entrando' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
