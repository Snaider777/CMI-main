# CMI Dashboard, Universidad de Sonsonate

A web dashboard for tracking institutional objectives at the Universidad de Sonsonate. The project is known as CMI (Control y Manejo de Información) and was built by a team of classmates with React and Vite as a university project.

![CMI dashboard with the objectives tree grid](docs/dashboard.png)

## Features

- Sidebar navigation with user menu, task sections and settings
- Objectives table built as a tree grid, with expandable sub objectives
- Create, edit and delete actions for every objective
- Percentage editing with an automatic total of the progress achieved
- Detail view for each objective, reachable with nested routes such as `/objetivo/1.2`
- Login page, route guard, loading and error states, plus Microsoft sign in, kept in the `Login` branch

The data shown on the default branch is generated with Faker, so the dashboard runs without a backend.

## Tech stack

React 18, Vite 6, React Router 7, TanStack Table 8, Faker, Boxicons and plain CSS.

## Getting started

You need Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the address that Vite prints, usually `http://localhost:5173`. Use `npm run build` for a production build.

## My contribution

Based on the commit history, I worked on these parts.

- The project setup, the first sidebar and the router layout
- The login page, the private route guard, the loading screen and the error handling, including the client calls to the authentication API
- The styling of the sidebar user card and the CMI logo
- The editing behavior of the objectives tree grid, the percentage calculation, the objective detail view and the styles of the table

The rest was built by my teammates. [Jonathan-GZX](https://github.com/Jonathan-GZX) wrote most of the dashboard layout, the sidebar and the tree grid base, and [Fort503](https://github.com/Fort503) added the Microsoft sign in. Other classmates contributed in their own branches, which are listed in the [contributors page](https://github.com/Snaider777/CMI-main/graphs/contributors).

## Español

Un panel web para dar seguimiento a los objetivos institucionales de la Universidad de Sonsonate. El proyecto se conoce como CMI (Control y Manejo de Información) y lo construimos en equipo con compañeros de clase usando React y Vite, como proyecto universitario.

### Qué incluye

- Navegación lateral con menú de usuario, secciones de tareas y ajustes
- Tabla de objetivos en forma de árbol, con sub objetivos que se expanden
- Acciones para crear, editar y eliminar cada objetivo
- Edición de porcentajes con el total de avance calculado automáticamente
- Vista de detalle de cada objetivo con rutas anidadas como `/objetivo/1.2`
- Página de inicio de sesión, protección de rutas, pantallas de carga y manejo de errores, además del acceso con Microsoft, guardados en la rama `Login`

Los datos de la rama principal se generan con Faker, así que el panel funciona sin servidor.

### Cómo ejecutarlo

Necesitas Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`. Con `npm run build` obtienes la versión de producción.

### Mi parte en el proyecto

Según el historial de commits, trabajé en estas partes.

- La configuración del proyecto, el primer menú lateral y la estructura de rutas
- La página de inicio de sesión, la protección de rutas privadas, la pantalla de carga y el manejo de errores, incluidas las llamadas al API de autenticación
- El estilo de la tarjeta de usuario del menú lateral y el logo del CMI
- El comportamiento de edición del árbol de objetivos, el cálculo de porcentajes, la vista de detalle de cada objetivo y los estilos de la tabla

El resto lo hicieron mis compañeros. [Jonathan-GZX](https://github.com/Jonathan-GZX) escribió gran parte del diseño del panel, el menú lateral y la base del árbol de objetivos, y [Fort503](https://github.com/Fort503) agregó el acceso con Microsoft. Otros compañeros aportaron en sus propias ramas, que aparecen en la [página de colaboradores](https://github.com/Snaider777/CMI-main/graphs/contributors).
