import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import TreeGrid from '../../pages/Inicio';
import NotFoundPage from '../../pages/NotFoundPage';
import Loading from '../Loading';
import ObjectiveDetail from './ObjectiveDetail';
import { QuickSearch } from './QuickSearch';
import SidebarComponent from './SidebarComponent';
import { useStore } from '../../state/context';

const PanelPage = lazy(() => import('../../pages/PanelPage'));
const TasksPage = lazy(() => import('../../pages/TasksPage'));
const ProfilePage = lazy(() => import('../../pages/ProfilePage'));
const NewUserPage = lazy(() => import('../../pages/NewUserPage'));
const RolesPage = lazy(() => import('../../pages/RolesPage'));
const NotificationsPage = lazy(() => import('../../pages/NotificationsPage'));
const SettingsPage = lazy(() => import('../../pages/SettingsPage'));

/** Las pestañas de un objetivo son una misma página, por eso no mueven el foco al título. */
const pageKey = (path) => path.replace(/^(\/objetivo\/[^/]+).*/, '$1');

export default function MainComponent() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  const { saved } = useStore();
  const [searching, setSearching] = useState(false);
  const main = useRef(null);
  const key = pageKey(pathname);
  const shown = useRef(key);

  useEffect(() => {
    if (shown.current === key) return undefined;
    shown.current = key;
    if (navigation !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    // Espera a que la página diferida esté dibujada antes de llevar el foco a su título,
    // o al enlace por el que se había salido de ella.
    let tries = 0;
    let frame = requestAnimationFrame(function focusTitle() {
      const title = main.current?.querySelector('[data-return]') ?? main.current?.querySelector('h1');
      if (title) title.focus({ preventScroll: true });
      else if (tries++ < 60) frame = requestAnimationFrame(focusTitle);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, navigation]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="shell">
      <a className="skip-link" href="#contenido" onClick={(event) => {
        event.preventDefault();
        main.current.focus();
      }}>
        Saltar al contenido
      </a>
      <SidebarComponent onSearch={() => setSearching(true)} />
      <main ref={main} id="contenido" className="main-container" tabIndex={-1}>
        {!saved && (
          <p role="alert" className="notice tone-danger save-notice">
            <CircleAlert aria-hidden="true" /> Este navegador no está guardando los cambios. Se perderán al cerrar la pestaña.
          </p>
        )}
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<TreeGrid />} />
            <Route path="/panel" element={<PanelPage />} />
            <Route path="/Dashboard" element={<Navigate to="/panel" replace />} />
            <Route path="/objetivo/:id/*" element={<ObjectiveDetail />} />
            <Route path="/tareas" element={<Navigate to="/tareas/en-progreso" replace />} />
            <Route path="/tareas/en-progreso" element={<TasksPage key="abiertas" />} />
            <Route path="/tareas/terminadas" element={<TasksPage key="terminadas" done />} />
            <Route path="/usuarios" element={<Navigate to="/usuarios/perfil" replace />} />
            <Route path="/usuarios/perfil" element={<ProfilePage />} />
            <Route path="/usuarios/nuevo" element={<NewUserPage />} />
            <Route path="/usuarios/roles" element={<RolesPage />} />
            <Route path="/notificaciones" element={<NotificationsPage />} />
            <Route path="/ajustes" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        <p className="demo-note">Datos de demostración, no son cifras de la universidad. Se guardan solo en este navegador.</p>
      </main>
      {searching && <QuickSearch onClose={() => setSearching(false)} />}
    </div>
  );
}
