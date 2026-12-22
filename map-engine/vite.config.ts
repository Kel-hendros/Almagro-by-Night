import { defineConfig } from 'vite';

/**
 * `npm run dev` sirve la página de prueba (index.html). `npm run build` genera
 * dist/abn-map-engine.js, que la app carga con un <script> y usa por `window.ABNMapEngine`,
 * y dist/abn-map-engine.css, con la apariencia de las piezas de Atlas que la app dibuja.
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
  // Al compilar como biblioteca Vite no reemplaza esto, y en el navegador no existe `process` (lo lee immer).
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  server: { port: 5173, strictPort: true },
  build: {
    target: 'es2022',
    sourcemap: 'hidden',
    lib: {
      entry: 'src/index.ts',
      name: 'ABNMapEngine',
      formats: ['iife'],
      fileName: () => 'abn-map-engine.js',
      // Las hojas de estilo de Atlas, compuestas en src/ui/atlas-ui.scss: la app la carga con un <link>.
      cssFileName: 'abn-map-engine',
    },
  },
});
