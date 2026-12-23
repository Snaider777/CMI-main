import { useEffect, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { flatten } from '../../lib/objectives';
import { matches } from '../../lib/format';
import { useStore } from '../../state/context';

const PAGES = [
  ['Inicio, tabla de objetivos', '/'],
  ['Panel y mapa estratégico', '/panel'],
  ['Tareas en progreso', '/tareas/en-progreso'],
  ['Tareas terminadas', '/tareas/terminadas'],
  ['Mi perfil', '/usuarios/perfil'],
  ['Crear nuevo usuario', '/usuarios/nuevo'],
  ['Roles y permisos', '/usuarios/roles'],
  ['Notificaciones', '/notificaciones'],
  ['Ajustes', '/ajustes'],
];

/** Buscador de todo el tablero, con el patrón combobox. El foco nunca sale del campo. */
export function QuickSearch({ onClose }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const objectives = flatten(state.objectives).map(({ node }) => ({ key: `o${node.id}`, kind: 'Objetivo', code: node.id, text: node.name, extra: node.owner, to: `/objetivo/${node.id}` }));
    const tasks = state.tasks.map((t) => ({ key: t.id, kind: 'Tarea', text: t.title, extra: t.owner, to: t.doneAt ? '/tareas/terminadas' : '/tareas/en-progreso' }));
    const pages = PAGES.map(([text, to]) => ({ key: to, kind: 'Vista', text, to }));
    if (!query.trim()) return pages;
    return [...objectives, ...tasks, ...pages].filter((r) => matches(`${r.code ?? ''} ${r.text} ${r.extra ?? ''}`, query)).slice(0, 12);
  }, [state.objectives, state.tasks, query]);

  // El foco se queda en el campo, así que el navegador no desplaza la lista por su cuenta.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId, results]);

  const go = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };
  const optionId = (index) => `${listId}-${index}`;

  return (
    <Dialog title="Buscar en el tablero" onClose={onClose}>
      <input
        type="text"
        className="input"
        role="combobox"
        aria-label="Objetivo, tarea o vista"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={results.length ? optionId(active) : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        data-autofocus
        placeholder="Objetivo, tarea o vista"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            if (results.length) setActive((active + step + results.length) % results.length);
          } else if (event.key === 'Enter') {
            event.preventDefault();
            go(results[active]);
          }
        }}
      />
      <ul id={listId} role="listbox" aria-label="Resultados" className="search-results">
        {results.map((item, index) => (
          <li
            key={item.key}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            // Sin movimiento real es la lista la que pasó por debajo del puntero.
            onPointerMove={(event) => (event.movementX || event.movementY) && setActive(index)}
            onClick={() => go(item)}
          >
            <span className="search-kind">{item.kind}</span>
            <span className="search-text">
              {item.code && <span className="code">{item.code}</span>} {item.text}
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className={results.length ? 'sr-only' : 'search-none'}>
        {results.length ? `${results.length} resultados` : 'Nada coincide. Prueba con otra palabra o con el código del objetivo.'}
      </p>
    </Dialog>
  );
}
