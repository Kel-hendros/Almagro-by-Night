import { defineConfig } from 'vite';

// Al subir una imagen desde la crónica solo necesitamos el trazador, sin cargar Pixi.
export default defineConfig({
  build: {
    target: 'es2022',
    emptyOutDir: false,
    sourcemap: 'hidden',
    lib: {
      entry: 'src/engine/decorSilhouette.ts',
      formats: ['es'],
      fileName: () => 'abn-decor.js',
    },
  },
});
