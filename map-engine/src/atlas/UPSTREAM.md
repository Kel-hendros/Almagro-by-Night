# Código de Atlas VTT

Todo lo que hay en esta carpeta viene de [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt), de Fabian Urbanek y sus colaboradores, bajo la licencia GNU AGPL v3.0 (ver `LICENSE`).

Los archivos están copiados sin modificar desde `src/app/` de Atlas, con las mismas rutas. No se editan a mano: los trae `scripts/lift_atlas.py`.

- Versión de Atlas: 0.22.1
- Commit: a0eb5c246252c7202db86e04624f3453ff25f273 2026-12-03
- Archivos: 696
- Paquetes externos que usan: clipper2-ts, pixi-viewport, pixi.js, zustand, zustand/middleware, zustand/vanilla, zustand/vanilla/shallow

## Reemplazos

Estos archivos no son de Atlas: ocupan el lugar del archivo de Atlas con esa ruta, que arrastra toda su aplicación. Se editan en `atlas-shims/`, y el script los copia acá.

- `storeFactory.ts`
- `ui/notice.ts`
