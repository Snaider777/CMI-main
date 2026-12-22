import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** GitHub Pages no conoce las rutas de React. Con esta copia, abrir un enlace directo carga la app. */
function pagesFallback() {
  let outDir = 'dist';
  return {
    name: 'pages-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      copyFileSync(`${outDir}/index.html`, `${outDir}/404.html`);
    },
  };
}

// Para publicar en una subcarpeta, por ejemplo BASE_PATH=/CMI-main/ npm run build
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), pagesFallback()],
});
