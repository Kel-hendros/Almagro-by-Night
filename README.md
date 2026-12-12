# Almagro by Night

Herramienta de gestión de campañas para Vampiro: La Mascarada. SPA en JavaScript vanilla con backend Supabase. GitHub Pages sirve los archivos de la raíz de `main`.

## Publicar cambios del mapa

Desde `map-engine/`, instalar dependencias con `npm ci` y compilar con `npm run build`. Incluir en el mismo commit los cambios de fuente y los tres archivos de `dist/` que usa la página (`abn-map-engine.js`, `abn-map-engine.css` y `abn-decor.js`). GitHub Pages no ejecuta Vite.

El mapa de Encuentros incorpora [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt) de Fabian Urbanek y colaboradores bajo AGPL-3.0. Ver [procedencia](map-engine/src/atlas/UPSTREAM.md) y [pruebas](tests/map-encounters/README.md).

## Licencia

Almagro by Night se distribuye bajo la licencia **GNU AGPL-3.0** (ver `LICENSE`).

## Créditos

- La banda de sonido en vivo genera el audio en el navegador con [Strudel](https://codeberg.org/uzu/strudel) (`@strudel/web`, AGPL-3.0).
