import { useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Bell, ChartNoAxesColumn, CircleCheckBig, ChevronsLeft, KeyRound, ListChecks, ListTree, LogOut, Menu, Search,
  Settings, UserPlus, UserRound, X,
} from 'lucide-react';
import { initials } from '../../lib/format';
import { useSettings, useStore, useToast } from '../../state/context';
import logo from '../../img/logo-uso.webp';

const GROUPS = [
  {
    title: 'Seguimiento',
    links: [
      { to: '/', label: 'Inicio', icon: ListTree, end: true },
      { to: '/panel', label: 'Panel', icon: ChartNoAxesColumn },
    ],
  },
  {
    title: 'Tareas',
    links: [
      { to: '/tareas/en-progreso', label: 'En progreso', icon: ListChecks },
      { to: '/tareas/terminadas', label: 'Terminadas', icon: CircleCheckBig },
    ],
  },
  {
    title: 'Usuarios',
    links: [
      { to: '/usuarios/perfil', label: 'Mi perfil', icon: UserRound },
      { to: '/usuarios/nuevo', label: 'Crear nuevo usuario', icon: UserPlus },
      { to: '/usuarios/roles', label: 'Roles y permisos', icon: KeyRound },
    ],
  },
];

function NavItem({ to, label, icon, end, count, onNavigate, active }) {
  const Icon = icon;
  return (
    <li>
      <NavLink to={to} end={end} className={({ isActive }) => `nav-link ${isActive || active ? 'is-active' : ''}`} title={label} onClick={onNavigate}>
        <Icon aria-hidden="true" />
        <span className="nav-label">{label}</span>
        {count > 0 && (
          <span className="nav-count">
            {count}
            <span className="sr-only"> sin leer</span>
          </span>
        )}
      </NavLink>
    </li>
  );
}

function SidebarContent({ onNavigate, onSearch }) {
  const { state, user, role, signOut } = useStore();
  const toast = useToast();
  const { pathname } = useLocation();
  const unread = state.notifications.filter((n) => !n.read).length;
  return (
    <>
      <button type="button" className="search-button" onClick={onSearch} title="Buscar">
        <Search aria-hidden="true" />
        <span className="nav-label">Buscar</span>
        <kbd className="nav-label">Ctrl K</kbd>
      </button>
      <nav aria-label="Principal" className="sidebar-nav">
        {GROUPS.map((group) => (
          <div key={group.title} className="nav-group">
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <NavItem key={link.to} {...link} onNavigate={onNavigate} active={link.to === '/' && pathname.startsWith('/objetivo')} />
              ))}
            </ul>
          </div>
        ))}
        <ul className="nav-group nav-end">
          <NavItem to="/notificaciones" label="Notificaciones" icon={Bell} count={unread} onNavigate={onNavigate} />
          <NavItem to="/ajustes" label="Ajustes" icon={Settings} onNavigate={onNavigate} />
        </ul>
      </nav>
      <div className="user-card">
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="user-text">
          <span className="user-name">{user.name}</span>
          <span className="user-role">{role?.name}</span>
        </span>
        <button type="button" className="icon-button" onClick={() => {
          toast.close();
          signOut();
        }} aria-label="Salir" title="Salir">
          <LogOut aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

const Brand = () => (
  <span className="brand">
    <img src={logo} alt="" width="34" height="40" />
    <span className="brand-text">
      <strong>CMI</strong> <span>Universidad de Sonsonate</span>
    </span>
  </span>
);

export default function SidebarComponent({ onSearch }) {
  const { settings, update } = useSettings();
  const drawer = useRef(null);
  const [open, setOpen] = useState(false);
  const close = () => drawer.current?.close();

  return (
    <>
      <header className={`sidebar ${settings.collapsed ? 'is-collapsed' : ''}`}>
        <div className="sidebar-head">
          <Brand />
          <button
            type="button"
            className="icon-button collapse"
            aria-label={settings.collapsed ? 'Ampliar el menú' : 'Reducir el menú'}
            onClick={() => update({ collapsed: !settings.collapsed })}
          >
            <ChevronsLeft aria-hidden="true" />
          </button>
        </div>
        <SidebarContent onSearch={onSearch} />
      </header>

      <header className="mobile-bar">
        <Brand />
        <button type="button" className="icon-button" aria-label="Buscar" onClick={onSearch}>
          <Search aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Abrir el menú"
          aria-expanded={open}
          onClick={() => {
            drawer.current.showModal();
            setOpen(true);
          }}
        >
          <Menu aria-hidden="true" />
        </button>
      </header>
      <dialog
        ref={drawer}
        className="drawer"
        aria-label="Menú"
        onClose={() => setOpen(false)}
        onPointerDown={(event) => event.target === drawer.current && close()}
      >
        {open && (
          <div className="drawer-body">
            <div className="sidebar-head">
              <Brand />
              <button type="button" className="icon-button" onClick={close} aria-label="Cerrar el menú">
                <X aria-hidden="true" />
              </button>
            </div>
            <SidebarContent
              onNavigate={close}
              onSearch={() => {
                close();
                onSearch();
              }}
            />
          </div>
        )}
      </dialog>
    </>
  );
}
