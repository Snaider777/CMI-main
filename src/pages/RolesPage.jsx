import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { PERMISSIONS } from '../data/seed';
import { usePageTitle } from '../hooks/usePageTitle';
import { initials } from '../lib/format';
import { useStore, useToast } from '../state/context';

export default function RolesPage() {
  usePageTitle('Roles y permisos');
  const { state, dispatch, can, user } = useStore();
  const toast = useToast();
  const allowed = can('usuarios');

  function toggle(role, permission) {
    dispatch({ type: 'role/toggle', role: role.id, permission: permission.id });
    const had = role.permissions.includes(permission.id);
    toast.show(`${role.name} ${had ? 'ya no puede' : 'ahora puede'} ${permission.label.toLowerCase()}.`);
  }

  return (
    <div className="page-narrow">
      <PageHeader title="Roles y permisos" intro={allowed ? 'Lo que marques aquí cambia de inmediato lo que cada cuenta puede hacer.' : 'Tu rol puede ver los permisos, pero no cambiarlos.'}>
        {allowed && <Link to="/usuarios/nuevo" className="button"><UserPlus aria-hidden="true" /> Crear usuario</Link>}
      </PageHeader>

      <section className="panel-block">
        <div className="block-head"><h2>Permisos por rol</h2></div>
        <div className="data-table-wrap">
          <table className="data-table matrix">
            <caption className="sr-only">Qué puede hacer cada rol</caption>
            <thead>
              <tr><th scope="col">Permiso</th>{state.roles.map((r) => <th key={r.id} scope="col">{r.name}</th>)}</tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((permission) => (
                <tr key={permission.id}>
                  <th scope="row">{permission.label}<span>{permission.hint}</span></th>
                  {state.roles.map((role) => {
                    // Quitarse este permiso dejaría la demostración sin quien lo devuelva.
                    const locked = role.id === 'admin' && permission.id === 'usuarios';
                    return (
                      <td key={role.id}>
                        <label className="check-target">
                          <input
                            type="checkbox"
                            checked={role.permissions.includes(permission.id)}
                            disabled={!allowed || locked}
                            aria-label={`${role.name}, ${permission.label.toLowerCase()}`}
                            onChange={() => toggle(role, permission)}
                          />
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">Administración siempre conserva la gestión de usuarios.</p>
      </section>

      <section className="panel-block">
        <div className="block-head"><h2>Cuentas</h2></div>
        <ul className="user-list">
          {state.users.map((account) => (
            <li key={account.id}>
              <span className="avatar" aria-hidden="true">{initials(account.name)}</span>
              <span className="account-text"><span className="account-name">{account.name}{account.id === user.id && ' (tú)'}</span><span className="account-role">{account.email}</span></span>
              <label className="select-field">
                <span className="sr-only">Rol de {account.name}</span>
                <select
                  className="input"
                  value={account.role}
                  disabled={!allowed || account.id === user.id}
                  onChange={(event) => {
                    dispatch({ type: 'user/update', id: account.id, changes: { role: event.target.value } });
                    toast.show(`${account.name} ahora tiene el rol ${state.roles.find((r) => r.id === event.target.value).name}.`);
                  }}
                >
                  {state.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={account.active}
                  disabled={!allowed || account.id === user.id}
                  aria-label={`Cuenta de ${account.name} activa`}
                  onChange={(event) => {
                    dispatch({ type: 'user/update', id: account.id, changes: { active: event.target.checked } });
                    toast.show(`La cuenta de ${account.name} quedó ${event.target.checked ? 'activa' : 'desactivada'}.`);
                  }}
                />
                <span>Activa</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
