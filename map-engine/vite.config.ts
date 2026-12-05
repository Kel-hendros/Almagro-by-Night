import { defineConfig } from 'vite';

/**
 * `npm run dev` sirve la página de prueba (index.html). `npm run build` genera un único
 * archivo, dist/abn-map-engine.js, que la app carga con un <script> y usa por
 * `window.ABNMapEngine`.
 */
export default defineConfig({
  // node_modules es un enlace a node_modules.nosync (iCloud no lo sincroniza): las rutas
  // se dejan como están escritas para que Vite siga viendo "node_modules".
  resolve: { preserveSymlinks: true },
  server: { port: 5173, strictPort: true },
  build: {
    target: 'es2022',
    sourcemap: true,
    lib: {
      entry: 'src/index.ts',
      name: 'ABNMapEngine',
      formats: ['iife'],
      fileName: () => 'abn-map-engine.js',
    },
  },
});
