import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router-dom';
import {
  getCoreRowModel, getExpandedRowModel, getFilteredRowModel, getSortedRowModel, useReactTable,
} from '@tanstack/react-table';
import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, CornerDownRight, Pencil, Plus, Search, Trash2, Undo2,
} from 'lucide-react';
import { ContributionStrip } from '../components/ContributionStrip';
import { NumberCell } from '../components/NumberCell';
import { EmptyState, Meter, PageHeader, StatusBadge } from '../components/ui';
import { useObjectiveActions } from '../hooks/useObjectiveActions';
import { usePageTitle } from '../hooks/usePageTitle';
import { date, percent, plural } from '../lib/format';
import {
  PERSPECTIVES, STATUS, STATUS_RULE, findNode, flatten, isLeaf, plannedTotal, progressOf, statusOf, totalOf, updateNode,
} from '../lib/objectives';
import { buildRows, countHits, formatSort, isHit, parseSort } from '../lib/rows';
import { useStore, useToast } from '../state/context';

const SEVERITY = ['nada', 'cumplido', 'ruta', 'riesgo', 'atrasado'];
/** En pantallas angostas no hay encabezados que tocar, así que el orden se elige en una lista. */
const SORTS = [
  ['', 'Código'],
  ['progress-asc', 'Menor avance'],
  ['progress-desc', 'Mayor avance'],
  ['status-asc', 'Estado, primero lo atrasado'],
  ['due-asc', 'Cierre más cercano'],
  ['weight-desc', 'Mayor peso'],
];
const byCode = (a, b) => a.original.node.id.localeCompare(b.original.node.id, 'es', { numeric: true });

/** Lo que la dirección no guarda, para encontrar la tabla igual al volver de un objetivo con Atrás. */
const memory = { expanded: null, id: null, scroll: 0 };

export default function TreeGrid() {
  usePageTitle('Objetivos');
  const { state, dispatch, actor, can, undoable, undo } = useStore();
  const toast = useToast();
  const region = useRef(null);
  const [params, setParams] = useSearchParams();
  const perspective = params.get('perspectiva') ?? '';
  const status = params.get('estado') ?? '';
  const query = params.get('buscar') ?? '';
  const order = params.get('orden');
  const sorting = useMemo(() => parseSort(order), [order]);
  const filter = { status, perspective, query };
  const filtering = Boolean(query || perspective || status);
  const [highlight, setHighlight] = useState(null);
  // Filas que dejaron de cumplir el filtro al editarlas. Se quedan a la vista hasta que el filtro cambie.
  const [kept, setKept] = useState(() => new Set());
  const [expanded, setExpanded] = useState(() => memory.expanded ??
    Object.fromEntries(state.objectives.filter((o) => statusOf(o, state.cutoff).id === 'atrasado').map((o) => [o.id, true])),
  );
  const actions = useObjectiveActions({ focusAfterDelete: () => region.current });
  const cameBack = useNavigationType() === 'POP';
  const [returnTo] = useState(() => (cameBack ? memory.id : null));

  useEffect(() => {
    memory.expanded = expanded;
  }, [expanded]);
  useLayoutEffect(() => {
    if (returnTo) window.scrollTo({ top: memory.scroll, behavior: 'instant' });
    // Vale para un solo regreso, para que un Atrás posterior no salte a un lugar viejo.
    memory.id = null;
  }, [returnTo]);

  const setParam = (changes) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  const setFilter = (changes) => {
    setKept(new Set());
    setParam(changes);
  };
  const clearFilters = () => {
    setFilter({ buscar: '', perspectiva: '', estado: '' });
    region.current.focus();
  };
  const keep = (row) => {
    if (filtering && isHit(row, filter)) setKept((current) => new Set(current).add(row.node.id));
  };

  const rows = useMemo(() => buildRows(state.objectives, state.cutoff), [state.objectives, state.cutoff]);
  const total = totalOf(state.objectives);
  const planned = plannedTotal(state.objectives, state.cutoff);
  const count = useMemo(() => flatten(state.objectives).length, [state.objectives]);

  /** Guarda desde la celda y dice en qué quedó el nivel de arriba, que es lo que cambia sin verse. */
  function edit(row, changes, what) {
    const { node } = row;
    keep(row);
    dispatch({ type: 'objective/edit', id: node.id, changes, actor });
    const objectives = updateNode(state.objectives, node.id, changes);
    const parent = findNode(objectives, node.id).parents.at(-1);
    const after = parent ? `El objetivo ${parent.id} queda en ${percent(progressOf(parent))} y el total en` : 'El total queda en';
    toast.show(`${what} de ${node.id} guardado. ${after} ${percent(totalOf(objectives))}.`);
  }

  /** Está a la vista solo porque contiene un resultado. */
  const isContext = (row) => filtering && !kept.has(row.id) && !isHit(row.original, filter);
  const reject = (node, what) => (text) => toast.show(`No se guardó ${text} como ${what} de ${node.id}. Usa un número de 0 a 100.`);
  function undoLast() {
    undo();
    toast.show(`${undoable.startsWith('los ') ? 'Se deshicieron' : 'Se deshizo'} ${undoable}.`);
  }

  const columns = [
    {
      id: 'name',
      header: 'Objetivo',
      accessorFn: (row) => row.node.name,
      sortingFn: byCode,
      cell: ({ row }) => {
        const { node } = row.original;
        const area = row.depth === 0 && PERSPECTIVES.find((p) => p.id === row.original.perspective)?.name;
        return (
          <div className="objective-cell" style={{ '--depth': row.depth }}>
            {row.getCanExpand() ? (
              <button
                type="button"
                className="expander"
                aria-expanded={row.getIsExpanded()}
                aria-label={`Subobjetivos de ${node.id}`}
                onClick={row.getToggleExpandedHandler()}
                disabled={filtering}
              >
                <ChevronRight aria-hidden="true" />
              </button>
            ) : (
              <span className="expander-space" aria-hidden="true" />
            )}
            <span className="code">{node.id}</span>
            <span className="objective-text">
              <Link
                to={`/objetivo/${node.id}`}
                data-return={returnTo === node.id || undefined}
                onClick={() => Object.assign(memory, { id: node.id, scroll: window.scrollY })}
              >
                {node.name}
                {isContext(row) && <span className="sr-only">, contiene resultados</span>}
              </Link>
              <span className="objective-area">
                {area}
                {/* Solo se ve cuando no cabe la columna Responsable. */}
                <span className="objective-owner">{area && ', '}{node.owner}</span>
              </span>
            </span>
          </div>
        );
      },
    },
    { id: 'owner', header: 'Responsable', accessorFn: (row) => row.node.owner },
    {
      id: 'due',
      header: 'Cierre',
      accessorFn: (row) => row.node.due,
      cell: ({ getValue }) => <time dateTime={getValue()}>{date(getValue())}</time>,
    },
    {
      id: 'weight',
      header: 'Peso',
      accessorFn: (row) => row.node.weight,
      cell: ({ row: { original } }) => (
        <NumberCell
          value={original.node.weight}
          label={`Peso de ${original.node.id}`}
          disabled={!can('editar')}
          onCommit={(weight) => edit(original, { weight }, 'Peso')}
          onInvalid={reject(original.node, 'peso')}
        />
      ),
    },
    {
      id: 'progress',
      header: 'Avance',
      accessorFn: (row) => row.progress ?? -1,
      // El primer clic sube lo que va peor, que es lo que se busca.
      sortDescFirst: false,
      cell: ({ row: { original } }) => {
        const { node, progress, planned: plan, status: state_ } = original;
        return (
          <div className="progress-cell">
            <Meter value={progress} planned={plan} tone={state_.tone} />
            {isLeaf(node) ? (
              <NumberCell
                value={node.progress}
                label={`Avance de ${node.id}, en porcentaje`}
                suffix="%"
                disabled={!can('editar')}
                onCommit={(value) => edit(original, { progress: value }, 'Avance')}
                onInvalid={reject(node, 'avance')}
              />
            ) : (
              <span className="progress-sum" title="Se calcula con sus subobjetivos">{percent(progress)}</span>
            )}
          </div>
        );
      },
    },
    {
      id: 'status',
      header: 'Estado',
      accessorFn: (row) => row.status.id,
      sortingFn: (a, b) => SEVERITY.indexOf(b.original.status.id) - SEVERITY.indexOf(a.original.status.id),
      cell: ({ row }) => (
        <>
          <StatusBadge status={row.original.status} />
          {filtering && kept.has(row.id) && !isHit(row.original, filter) && <span className="status-note">Ya no cumple el filtro</span>}
        </>
      ),
    },
    {
      id: 'include',
      header: 'Incluir',
      enableSorting: false,
      cell: ({ row: { original, original: { node } } }) => (
        <label className="check-target">
          <input
            type="checkbox"
            checked={node.include}
            disabled={!can('editar')}
            aria-label={`Incluir ${node.id} en el cálculo`}
            onChange={(event) => edit(original, { include: event.target.checked }, 'Cambio')}
          />
          <span className="include-label" aria-hidden="true">Incluir</span>
        </label>
      ),
    },
    {
      id: 'actions',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original, original: { node } } }) => (
        <div className="row-actions">
          {can('crear') && (
            <button type="button" className="icon-button" aria-label={`Crear subobjetivo de ${node.id}`} title="Crear subobjetivo" onClick={() => { keep(original); actions.create(node.id); }}>
              <CornerDownRight aria-hidden="true" />
            </button>
          )}
          {can('editar') && (
            <button type="button" className="icon-button" aria-label={`Editar ${node.id}`} title="Editar" onClick={() => { keep(original); actions.edit(node.id); }}>
              <Pencil aria-hidden="true" />
            </button>
          )}
          {can('eliminar') && (
            <button type="button" className="icon-button is-danger" aria-label={`Eliminar ${node.id}`} title="Eliminar" onClick={() => actions.askDelete(node.id)}>
              <Trash2 aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasActions = can('crear') || can('editar') || can('eliminar');
  const table = useReactTable({
    data: rows,
    columns,
    state: {
      sorting,
      expanded: filtering ? true : expanded,
      // Los tres filtros van juntos, así la tabla y el contador usan la misma regla.
      globalFilter: filtering ? { ...filter, kept } : undefined,
      columnVisibility: { actions: hasActions },
    },
    getRowId: (row) => row.node.id,
    getSubRows: (row) => row.children,
    globalFilterFn: (row, _column, value) => value.kept.has(row.id) || isHit(row.original, value),
    getColumnCanGlobalFilter: (column) => column.id === 'name',
    filterFromLeafRows: true,
    // Sin esto la tabla se reinicia en cada dibujo y nunca termina, porque las columnas dependen de los permisos.
    autoResetAll: false,
    onSortingChange: (change) => setParam({ orden: formatSort(typeof change === 'function' ? change(sorting) : change) }),
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });

  const visible = table.getRowModel().rows;
  const allOpen = table.getIsAllRowsExpanded();
  const hits = filtering ? countHits(rows, filter) : count;
  const sortValue = formatSort(sorting);
  const rootOf = (id) => id.split('.')[0];

  return (
    <>
      <PageHeader title="Objetivos institucionales" intro={`Plan 2026, con datos al ${date(state.cutoff)}`}>
        {can('crear') && (
          <button type="button" className="button" onClick={() => actions.create()}>
            <Plus aria-hidden="true" /> Agregar objetivo
          </button>
        )}
      </PageHeader>

      <section className="total" aria-label="Porcentaje total alcanzado">
        <div className="total-figure">
          <p className="total-number">{percent(total)}</p>
          <p className="total-label">Porcentaje total alcanzado</p>
          <p className="total-plan">A esta fecha el plan pedía {percent(planned)}</p>
        </div>
        <figure>
          <ContributionStrip objectives={state.objectives} cutoff={state.cutoff} active={highlight} onActive={setHighlight} />
          <figcaption>
            Cada columna es un objetivo. Su ancho es lo que pesa, lo lleno es su avance, la línea marca lo planificado y el color indica su estado. {STATUS_RULE}
          </figcaption>
        </figure>
      </section>

      <div className="toolbar" role="search">
        <label className="search-field">
          <Search aria-hidden="true" />
          <span className="sr-only">Buscar por nombre, código o responsable</span>
          <input type="search" className="input" placeholder="Nombre, código o responsable" value={query} onChange={(event) => setFilter({ buscar: event.target.value })} />
        </label>
        <label className="select-field">
          <span className="sr-only">Perspectiva</span>
          <select className="input" value={perspective} onChange={(event) => setFilter({ perspectiva: event.target.value })}>
            <option value="">Todas las perspectivas</option>
            {PERSPECTIVES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="select-field">
          <span className="sr-only">Estado</span>
          <select className="input" value={status} onChange={(event) => setFilter({ estado: event.target.value })}>
            <option value="">Todos los estados</option>
            {Object.values(STATUS).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <button type="button" className="button button-quiet" onClick={() => setExpanded(allOpen ? {} : true)} disabled={filtering}>
          {allOpen ? <ChevronsDownUp aria-hidden="true" /> : <ChevronsUpDown aria-hidden="true" />}
          {allOpen ? 'Contraer todo' : 'Expandir todo'}
        </button>
        {(hasActions || undoable) && (
          // Sin disabled, porque al deshacer lo último el botón perdería el foco.
          <button
            type="button"
            className="button button-quiet"
            aria-disabled={!undoable}
            aria-label={undoable ? `Deshacer ${undoable}` : undefined}
            title={undoable ? `Deshacer ${undoable}` : 'No hay cambios que deshacer'}
            onClick={() => undoable && undoLast()}
          >
            <Undo2 aria-hidden="true" /> Deshacer
          </button>
        )}
        <p className="toolbar-count" role="status">
          {filtering ? `${hits} de ${count} ${hits === 1 ? 'cumple' : 'cumplen'} el filtro` : plural(count, 'objetivo', 'objetivos')}
        </p>
      </div>

      <div ref={region} className="table-region" role="region" aria-label="Tabla de objetivos" tabIndex={-1}>
        {visible.length === 0 ? (
          <EmptyState title="Ningún objetivo coincide con los filtros">
            <button type="button" className="button button-quiet" onClick={clearFilters}>Quitar filtros</button>
          </EmptyState>
        ) : (
          <>
            <label className="sort-field">
              Ordenar por
              <select
                className="input"
                value={sortValue}
                onChange={(event) => setParam({ orden: event.target.value })}
              >
                {SORTS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                {/* Un orden que solo se puede elegir en los encabezados. */}
                {!SORTS.some(([value]) => value === sortValue) && (
                  <option value={sortValue}>
                    {columns.find((c) => c.id === sorting[0].id).header}, {sorting[0].desc ? 'descendente' : 'ascendente'}
                  </option>
                )}
              </select>
            </label>
            <table className="treegrid-table" role="table">
              <caption className="sr-only">Objetivos con sus subobjetivos. Los avances de los niveles superiores se calculan solos.</caption>
              <thead role="rowgroup">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id} role="row">
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          role="columnheader"
                          scope="col"
                          className={`col-${header.id}`}
                          aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                        >
                          {header.column.getCanSort() ? (
                            <button type="button" className="sort-button" onClick={header.column.getToggleSortingHandler()}>
                              {header.column.columnDef.header}
                              {sorted === 'asc' && <ArrowUp aria-hidden="true" />}
                              {sorted === 'desc' && <ArrowDown aria-hidden="true" />}
                              {!sorted && <ArrowUpDown className="sort-hint" aria-hidden="true" />}
                            </button>
                          ) : (
                            header.column.columnDef.header
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody role="rowgroup">
                {visible.map((row) => (
                  <tr
                    key={row.id}
                    role="row"
                    data-depth={row.depth}
                    className={`${row.original.node.include ? '' : 'is-excluded'} ${highlight && highlight === rootOf(row.id) ? 'is-lit' : ''} ${isContext(row) ? 'is-context' : ''}`}
                    onPointerEnter={() => setHighlight(rootOf(row.id))}
                    onPointerLeave={() => setHighlight(null)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} role="cell" className={`col-${cell.column.id}`}>
                        {/* Se llama como función y no como componente, para no perder el foco ni lo escrito al volver a dibujar. */}
                        {cell.column.columnDef.cell(cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
      {actions.dialogs}
    </>
  );
}
