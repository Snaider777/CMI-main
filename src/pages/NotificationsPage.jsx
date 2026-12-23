import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CircleCheck, ClockAlert, TriangleAlert } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/ui';
import { usePageTitle } from '../hooks/usePageTitle';
import { dateTime, plural } from '../lib/format';
import { useStore, useToast } from '../state/context';

const ICON = { ok: CircleCheck, warn: TriangleAlert, danger: ClockAlert, brand: Bell };

export default function NotificationsPage() {
  usePageTitle('Notificaciones');
  const { state, dispatch } = useStore();
  const toast = useToast();
  const unread = state.notifications.filter((n) => !n.read).length;
  return (
    <div className="page-narrow">
      <PageHeader title="Notificaciones" intro={unread ? plural(unread, 'aviso sin leer', 'avisos sin leer') : 'Todo leído'}>
        {unread > 0 && (
          <button
            type="button"
            className="button button-quiet"
            onClick={() => {
              dispatch({ type: 'notification/read' });
              toast.show('Todos los avisos quedaron leídos.');
              document.querySelector('main h1')?.focus();
            }}
          >
            <CheckCheck aria-hidden="true" /> Marcar todo como leído
          </button>
        )}
      </PageHeader>
      {state.notifications.length === 0 ? (
        <EmptyState title="No hay avisos" />
      ) : (
        <ul className="notification-list">
          {state.notifications.map((n) => {
            const Icon = ICON[n.tone] ?? Bell;
            return (
              <li key={n.id} className={n.read ? '' : 'is-unread'}>
                <span className={`notification-icon tone-${n.tone}`} aria-hidden="true"><Icon /></span>
                <div>
                  <Link to={n.to} onClick={() => dispatch({ type: 'notification/read', id: n.id })}>
                    {!n.read && <span className="sr-only">Sin leer. </span>}
                    {n.text}
                  </Link>
                  <p className="timeline-meta"><time dateTime={n.at}>{dateTime(n.at)}</time></p>
                </div>
                <button type="button" className="button button-quiet button-s" onClick={() => dispatch({ type: 'notification/read', id: n.id, read: !n.read })} aria-label={`${n.read ? 'Marcar no leído' : 'Marcar leído'}, ${n.text}`}>
                  {n.read ? 'Marcar no leído' : 'Marcar leído'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
