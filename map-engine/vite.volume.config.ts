import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// La vista plana no descarga Three. El módulo se importa al elegir 3D.
export default defineConfig({
  build: {
    target: 'es2022',
    emptyOutDir: false,
    rolldownOptions: { output: { banner: '/*!\n' + readFileSync('node_modules/three/LICENSE', 'utf8') + '\n*/' } },
    lib: {
      entry: 'src/volume/view.js',
      formats: ['es'],
      fileName: () => 'abn-volume.js',
    },
  },
});
