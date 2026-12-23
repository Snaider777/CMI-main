# CMI Dashboard, Universidad de Sonsonate

A web dashboard to follow the institutional objectives of the Universidad de Sonsonate. The project is known as CMI (Control y Manejo de Información). It started as a university project built with classmates, and this version completes the idea with a new design and every section of the menu working.

![Objectives table with the total progress and the weight of each objective](docs/dashboard.png)

All the data is made up. It does not describe the real university, it has no names of people, and it is saved only in your browser. There is no server and the login never asks for a password.

## What you can do

- Follow 34 objectives in a tree table with sorting, search, filters and editing inside the cell
- Create, edit and delete objectives in dialogs, and undo your latest changes
- See in the strategy map which objectives push others forward. Focus one and its whole chain lights up
- Read the same relations as a list, which is the first view on phones
- Compare progress against the plan by perspective and month by month
- Open an objective to see its sub objectives, its tasks and a history that writes itself
- Close and reopen tasks, create users and change what each role can do
- Pick a light, dark or system theme and a comfortable or compact table

![Strategy map with the chain of one objective highlighted](docs/panel.png)

![Detail of an objective with its yearly progress and tasks](docs/objetivo.png)

![The table and the detail on a phone](docs/movil.png)

## How progress is calculated

- An objective without sub objectives keeps the percentage you write
- An objective with sub objectives takes the average of the included ones, and each one counts according to its weight
- Objectives that are not included, or that weigh zero, do not count
- The institutional total applies the same rule to the main objectives
- The plan is a straight line from the start date to the end date. More than 10 points behind it is at risk, and more than 25 points behind it, or past its end date, is late

The rule lives in [src/lib/objectives.js](src/lib/objectives.js) and has its own tests.

## Getting started

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address that Vite prints, usually `http://localhost:5173`, and choose one of the demo accounts. Each role can do different things.

- `npm test` runs the tests of the calculation and the saved data
- `npm run lint` checks the code with ESLint
- `npm run build` creates the production version in `dist`

To publish it in a subfolder, set `BASE_PATH` before the build, for example `BASE_PATH=/CMI-main/ npm run build`.

## Tech stack

React 18, Vite 6, React Router 7, TanStack Table 8, Lucide icons, Encode Sans, Vitest and plain CSS with design tokens. The map and the charts are SVG without a chart library.

## Who did what

### The original team project

Based on the commit history, I worked on these parts.

- The project setup, the first sidebar and the router layout
- The login page, the private route guard, the loading screen and the error handling, including the client calls to the authentication API
- The styling of the sidebar user card and the CMI logo
- The editing behavior of the objectives tree grid, the percentage calculation, the objective detail view and the styles of the table

The rest was built by my teammates. [Jonathan-GZX](https://github.com/Jonathan-GZX) wrote most of the dashboard layout, the sidebar and the tree grid base, and [Fort503](https://github.com/Fort503) added the Microsoft sign in, which is kept in the `Login` branch. Other classmates contributed in their own branches, which are listed in the [contributors page](https://github.com/Snaider777/CMI-main/graphs/contributors).

### This version

I finished this version on my own, with AI assisted development. I kept the idea, the menu and the nested routes from the team project. The new parts are the design, the strategy map, the weighted calculation, the detail sections, the tasks, users, roles, notifications and settings pages, the demo data and the tests.

## Español

Un panel web para dar seguimiento a los objetivos institucionales de la Universidad de Sonsonate. El proyecto se conoce como CMI (Control y Manejo de Información). Nació como proyecto universitario hecho con compañeros de clase, y esta versión completa la idea con un diseño nuevo y con todas las secciones del menú funcionando.

Todos los datos son inventados. No describen a la universidad real, no incluyen nombres de personas y se guardan solo en tu navegador. No hay servidor y la entrada nunca pide una contraseña.

### Qué puedes hacer

- Seguir 34 objetivos en una tabla en árbol con orden, búsqueda, filtros y edición en la celda
- Crear, editar y eliminar objetivos en diálogos, y deshacer los últimos cambios
- Ver en el mapa estratégico qué objetivos impulsan a otros. Al enfocar uno se ilumina toda su cadena
- Leer las mismas relaciones en una lista, que es la vista inicial en el teléfono
- Comparar el avance contra el plan por perspectiva y mes a mes
- Abrir un objetivo para ver sus subobjetivos, sus tareas y un historial que se escribe solo
- Terminar y reabrir tareas, crear usuarios y cambiar lo que puede hacer cada rol
- Elegir tema claro, oscuro o del sistema, y una tabla cómoda o compacta

### Cómo se calcula el avance

- Un objetivo sin subobjetivos conserva el porcentaje que escribas
- Un objetivo con subobjetivos toma el promedio de los incluidos, y cada uno cuenta según su peso
- Los que no están incluidos, o pesan cero, no cuentan
- El total institucional aplica la misma regla a los objetivos principales
- El plan es una línea recta entre la fecha de inicio y la de cierre. Con más de 10 puntos por debajo está en riesgo, y con más de 25, o con la fecha vencida, está atrasado

La regla vive en [src/lib/objectives.js](src/lib/objectives.js) y tiene sus propias pruebas.

### Cómo ejecutarlo

Necesitas Node.js 22.12 o superior.

```bash
npm install
npm run dev
```

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`, y elige una de las cuentas de demostración. Cada rol puede hacer cosas distintas.

- `npm test` corre las pruebas del cálculo y de los datos guardados
- `npm run lint` revisa el código con ESLint
- `npm run build` crea la versión de producción en `dist`

Para publicarlo en una subcarpeta, define `BASE_PATH` antes de construir, por ejemplo `BASE_PATH=/CMI-main/ npm run build`.

### Quién hizo qué

#### El proyecto original del equipo

Según el historial de commits, trabajé en estas partes.

- La configuración del proyecto, el primer menú lateral y la estructura de rutas
- La página de inicio de sesión, la protección de rutas privadas, la pantalla de carga y el manejo de errores, incluidas las llamadas al API de autenticación
- El estilo de la tarjeta de usuario del menú lateral y el logo del CMI
- El comportamiento de edición del árbol de objetivos, el cálculo de porcentajes, la vista de detalle de cada objetivo y los estilos de la tabla

El resto lo hicieron mis compañeros. [Jonathan-GZX](https://github.com/Jonathan-GZX) escribió gran parte del diseño del panel, el menú lateral y la base del árbol de objetivos, y [Fort503](https://github.com/Fort503) agregó el acceso con Microsoft, que se conserva en la rama `Login`. Otros compañeros aportaron en sus propias ramas, que aparecen en la [página de colaboradores](https://github.com/Snaider777/CMI-main/graphs/contributors).

#### Esta versión

Terminé esta versión por mi cuenta, con desarrollo asistido por IA. Conservé la idea, el menú y las rutas anidadas del proyecto del equipo. Lo nuevo es el diseño, el mapa estratégico, el cálculo por peso, las secciones del detalle, las páginas de tareas, usuarios, roles, notificaciones y ajustes, los datos de demostración y las pruebas.
