# Código de Atlas VTT

Todo lo que hay en esta carpeta viene de [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt), de Fabian Urbanek y sus colaboradores, bajo la licencia GNU AGPL v3.0 (ver `LICENSE`).

Los archivos están copiados sin modificar desde `src/app/` de Atlas, con las mismas rutas. No se editan a mano: los trae `scripts/lift_atlas.py`.

- Versión de Atlas: 0.22.1
- Commit: a0eb5c246252c7202db86e04624f3453ff25f273 2026-12-03
- Archivos: 1101
- Paquetes externos que usan: clipper2-ts, obsidian, pixi-viewport, pixi.js, zustand, zustand/middleware, zustand/vanilla, zustand/vanilla/shallow

## Estilos

18 hojas de estilo de Atlas, también sin modificar: las de `src/app/` están acá con su ruta, y las de la carpeta `styles/` de Atlas (sus medidas y sus mixins) en `map-engine/styles/`. De `styles/main.scss`, la hoja de toda la aplicación de Atlas, solo las reglas que nombra `scripts/atlas-main-rules.txt` (37), copiadas sin tocar a `styles/_main-rules.scss`. Las compone `src/ui/atlas-ui.scss`, que es nuestro.

## Reemplazos

Estos archivos no son de Atlas: ocupan el lugar del archivo de Atlas con esa ruta, que arrastra toda su aplicación. Se editan en `atlas-shims/`, y el script los copia acá.

- `creatures/CreatureIndex.ts`
- `links/atlasLinkTargets.ts`
- `online/protocol/index.ts`
- `packages/components/toolbar/selectionMenuStyles.tsx`
- `pixi/pinMenu.ts`
- `pixi/pinSceneLevelMenu.ts`
- `pixi/pointer/mapLayers.ts`
- `react/components/context-menu/AtlasContextMenu.tsx`
- `react/root/ContextMenuContext.tsx`
- `selection/selectionMenu.tsx`
- `services/SettingsService.ts`
- `services/sceneLinks.ts`
- `storeFactory.ts`
- `stores/sceneObjectsSlice.ts`
- `stores/uiSlice.ts`
- `tools/pinNoteLink.ts`
- `ui/notice.ts`
- `utils/activeLeafGuard.ts`

## Paquetes reemplazados

El código de esta carpeta importa estos paquetes, que acá no existen: en su lugar se usa nuestro archivo de `atlas-modules/`, que tiene solo lo que ese código nombra.

- `obsidian`
