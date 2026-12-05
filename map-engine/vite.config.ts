import { defineConfig } from 'vite';

/**
 * `npm run dev` sirve la página de prueba (index.html). `npm run build` genera un único
 * archivo, dist/abn-map-engine.js, que la app carga con un <script> y usa por
 * `window.ABNMapEngine`.
 */
export default defineConfig({
  // node_modules es un enlace a node_modules.nosync (iCloud no lo sincroniza): las rutas
  // se dejan como están escritas para que Vite siga viendo "node_modules".
  resolve: {
    preserveSymlinks: true,
    // El historial de Atlas importa `zustand`, cuya entrada principal pide React; el motor solo usa la parte sin React.
    alias: [
      { find: /^zustand$/, replacement: 'zustand/vanilla' },
      // Lo poco que el código de Atlas nombra de Obsidian, dicho por nosotros (atlas-modules/obsidian.ts).
      { find: /^obsidian$/, replacement: decodeURIComponent(new URL('./atlas-modules/obsidian.ts', import.meta.url).pathname) },
    ],
  },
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
