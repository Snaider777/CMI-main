import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getCoreRowModel, getExpandedRowModel, getFilteredRowModel, getSortedRowModel, useReactTable,
} from '@tanstack/react-table';
import {
  ArrowDown, ArrowUp, ChevronRight, ChevronsDownUp, ChevronsUpDown, CornerDownRight, Pencil, Plus, Search, Trash2,
} from 'lucide-react';
import { ContributionStrip } from '../components/ContributionStrip';
import { NumberCell } from '../components/NumberCell';
import { EmptyState, Meter, PageHeader, StatusBadge } from '../components/ui';
import { useObjectiveActions } from '../hooks/useObjectiveActions';
import { usePageTitle } from '../hooks/usePageTitle';
import { date, matches, percent, plural } from '../lib/format';
import {
  PERSPECTIVES, STATUS, findNode, flatten, isLeaf, plannedOf, plannedTotal, progressOf, statusOf, totalOf, updateNode,
} from '../lib/objectives';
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

/** Una fila por objetivo con lo ya calculado, para que ordenar y filtrar usen lo mismo que se ve. */
function buildRows(nodes, cutoff, perspective) {
  return nodes.map((node) => {
    const area = perspective ?? node.perspective;
    return {
      node,
      perspective: area,
      progress: progressOf(node),
      planned: plannedOf(node, cutoff),
      status: statusOf(node, cutoff),
      children: buildRows(node.children ?? [], cutoff, area),
    };
  });
}

const filters = {
  equals: (row, column, value) => !value || row.getValue(column) === value,
  text: (row, _column, value) => matches(`${row.original.node.id} ${row.original.node.name} ${row.original.node.owner}`, value),
};

export default function TreeGrid() {
  usePageTitle('Objetivos');
  const { state, dispatch, actor, can } = useStore();
  const toast = useToast();
  const region = useRef(null);
  const [params, setParams] = useSearchParams();
  const perspective = params.get('perspectiva') ?? '';
  const status = params.get('estado') ?? '';
  const query = params.get('buscar') ?? '';
  const [sorting, setSorting] = useState([]);
  const [highlight, setHighlight] = useState(null);
  const [expanded, setExpanded] = useState(() =>
    Object.fromEntries(state.objectives.filter((o) => statusOf(o, state.cutoff).id === 'atrasado').map((o) => [o.id, true])),
  );
  const actions = useObjectiveActions({ focusAfterDelete: () => region.current });

  const setParam = (key, value) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });

  const rows = useMemo(() => buildRows(state.objectives, state.cutoff), [state.objectives, state.cutoff]);
  const total = totalOf(state.objectives);
  const planned = plannedTotal(state.objectives, state.cutoff);
  const count = useMemo(() => flatten(state.objectives).length, [state.objectives]);

  /** Guarda desde la celda y dice en qué quedó el nivel de arriba, que es lo que cambia sin verse. */
  function edit(node, changes, what) {
    dispatch({ type: 'objective/edit', id: node.id, changes, actor });
    const objectives = updateNode(state.objectives, node.id, changes);
    const parent = findNode(objectives, node.id).parents.at(-1);
    const after = parent ? `El objetivo ${parent.id} queda en ${percent(progressOf(parent))} y el total en` : 'El total queda en';
    toast.show(`${what} de ${node.id} guardado. ${after} ${percent(totalOf(objectives))}.`);
  }

  const columns = [
    {
      id: 'name',
      header: 'Objetivo',
      accessorFn: (row) => row.node.name,
      sortingFn: byCode,
      cell: ({ row }) => {
        const { node, perspective: area } = row.original;
        return (
          <div className="objective-cell" style={{ '--depth': row.depth }}>
            {row.getCanExpand() ? (
              <button
                type="button"
                className="expander"
                aria-expanded={row.getIsExpanded()}
                aria-label={`Sub objetivos de ${node.id}`}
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
              <Link to={`/objetivo/${node.id}`}>{node.name}</Link>
              {row.depth === 0 && <span className="objective-area">{PERSPECTIVES.find((p) => p.id === area)?.name}</span>}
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
      cell: ({ row: { original: { node } } }) => (
        <NumberCell value={node.weight} label={`Peso de ${node.id}`} disabled={!can('editar')} onCommit={(weight) => edit(node, { weight: Math.min(100, Math.max(0, weight)) }, 'Peso')} />
      ),
    },
    {
      id: 'progress',
      header: 'Avance',
      accessorFn: (row) => row.progress ?? -1,
      cell: ({ row: { original: { node, progress, planned: plan, status: state_ } } }) => (
        <div className="progress-cell">
          <Meter value={progress} planned={plan} tone={state_.tone} />
          {isLeaf(node) ? (
            <NumberCell value={node.progress} label={`Avance de ${node.id}, en porcentaje`} suffix="%" disabled={!can('editar')} onCommit={(value) => edit(node, { progress: Math.min(100, Math.max(0, value)) }, 'Avance')} />
          ) : (
            <span className="progress-sum" title="Se calcula con sus sub objetivos">{percent(progress)}</span>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Estado',
      accessorFn: (row) => row.status.id,
      sortingFn: (a, b) => SEVERITY.indexOf(b.original.status.id) - SEVERITY.indexOf(a.original.status.id),
      filterFn: filters.equals,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'include',
      header: 'Incluir',
      enableSorting: false,
      cell: ({ row: { original: { node } } }) => (
        <label className="check-target">
          <input
            type="checkbox"
            checked={node.include}
            disabled={!can('editar')}
            aria-label={`Incluir ${node.id} en el cálculo`}
            onChange={(event) => edit(node, { include: event.target.checked }, 'Cambio')}
          />
          <span className="include-label" aria-hidden="true">Incluir</span>
        </label>
      ),
    },
    {
      id: 'actions',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: { node } } }) => (
        <div className="row-actions">
          {can('crear') && (
            <button type="button" className="icon-button" aria-label={`Crear sub objetivo de ${node.id}`} title="Crear sub objetivo" onClick={() => actions.create(node.id)}>
              <CornerDownRight aria-hidden="true" />
            </button>
          )}
          {can('editar') && (
            <button type="button" className="icon-button" aria-label={`Editar ${node.id}`} title="Editar" onClick={() => actions.edit(node.id)}>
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
    { id: 'perspective', accessorFn: (row) => row.perspective, filterFn: filters.equals },
  ];

  const filtering = Boolean(query || perspective || status);
  const hasActions = can('crear') || can('editar') || can('eliminar');
  const table = useReactTable({
    data: rows,
    columns,
    state: {
      sorting,
      expanded: filtering ? true : expanded,
      globalFilter: query,
      columnFilters: [
        ...(perspective ? [{ id: 'perspective', value: perspective }] : []),
        ...(status ? [{ id: 'status', value: status }] : []),
      ],
      columnVisibility: { perspective: false, actions: hasActions },
    },
    getRowId: (row) => row.node.id,
    getSubRows: (row) => row.children,
    globalFilterFn: filters.text,
    getColumnCanGlobalFilter: (column) => column.id === 'name',
    filterFromLeafRows: true,
    // Sin esto la tabla se reinicia en cada dibujo y nunca termina, porque las columnas dependen de los permisos.
    autoResetAll: false,
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });

  const visible = table.getRowModel().rows;
  const allOpen = table.getIsAllRowsExpanded();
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
            Cada columna es un objetivo. Su ancho es lo que pesa, lo lleno es su avance y la línea marca lo planificado.
          </figcaption>
        </figure>
      </section>

      <div className="toolbar" role="search">
        <label className="search-field">
          <Search aria-hidden="true" />
          <span className="sr-only">Buscar por nombre, código o responsable</span>
          <input type="search" className="input" placeholder="Nombre, código o responsable" value={query} onChange={(event) => setParam('buscar', event.target.value)} />
        </label>
        <label className="select-field">
          <span className="sr-only">Perspectiva</span>
          <select className="input" value={perspective} onChange={(event) => setParam('perspectiva', event.target.value)}>
            <option value="">Todas las perspectivas</option>
            {PERSPECTIVES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="select-field">
          <span className="sr-only">Estado</span>
          <select className="input" value={status} onChange={(event) => setParam('estado', event.target.value)}>
            <option value="">Todos los estados</option>
            {Object.values(STATUS).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <button type="button" className="button button-quiet" onClick={() => setExpanded(allOpen ? {} : true)} disabled={filtering}>
          {allOpen ? <ChevronsDownUp aria-hidden="true" /> : <ChevronsUpDown aria-hidden="true" />}
          {allOpen ? 'Contraer todo' : 'Expandir todo'}
        </button>
        <p className="toolbar-count" role="status">
          {filtering ? `${visible.length} de ${count} objetivos` : plural(count, 'objetivo', 'objetivos')}
        </p>
      </div>

      <div ref={region} className="table-region" role="region" aria-label="Tabla de objetivos" tabIndex={-1}>
        {visible.length === 0 ? (
          <EmptyState title="Ningún objetivo coincide con los filtros">
            <button type="button" className="button button-quiet" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>
          </EmptyState>
        ) : (
          <>
            <label className="sort-field">
              Ordenar por
              <select
                className="input"
                value={sorting[0] ? `${sorting[0].id}-${sorting[0].desc ? 'desc' : 'asc'}` : ''}
                onChange={(event) => {
                  const [id, way] = event.target.value.split('-');
                  setSorting(id ? [{ id, desc: way === 'desc' }] : []);
                }}
              >
                {SORTS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
            <table className="treegrid-table" role="table">
              <caption className="sr-only">Objetivos con sus sub objetivos. Los avances de los niveles superiores se calculan solos.</caption>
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
                    className={`${row.original.node.include ? '' : 'is-excluded'} ${highlight && highlight === rootOf(row.id) ? 'is-lit' : ''}`}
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
