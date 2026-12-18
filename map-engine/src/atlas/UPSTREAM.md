# Código de Atlas VTT

Todo lo que hay en esta carpeta viene de [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt), de Fabian Urbanek y sus colaboradores, bajo la licencia GNU AGPL v3.0 (ver `LICENSE`).

Los archivos se traen desde `src/app/` de Atlas, con las mismas rutas. No se editan a mano: los trae `scripts/lift_atlas.py`.

- Versión de Atlas: 0.23.0
- Commit: 601aa3d3def9c4282959ff7f1a2d078655002c16 2026-12-11
- Archivos: 805
- Paquetes externos que usan: clipper2-ts, obsidian, pixi-viewport, pixi.js, zustand, zustand/middleware, zustand/vanilla, zustand/vanilla/shallow

## Estilos

18 hojas de estilo de Atlas: las de `src/app/` están acá con su ruta, y las de la carpeta `styles/` de Atlas (sus medidas y sus mixins) en `map-engine/styles/`. De `styles/main.scss`, la hoja de toda la aplicación de Atlas, solo las reglas que nombra `scripts/atlas-main-rules.txt` (37), extraídas a `styles/_main-rules.scss`. Las compone `src/ui/atlas-ui.scss`, que es nuestro.

## Archivos compartidos

El mapa recibe el resultado de la ficha por las notificaciones de la app. El importador excluye los dados, las tablas aleatorias y el generador de botín de Atlas. También adapta los textos, el teclado, el cubo de salas, los bloqueos, las ventanas, las auras y el menú de las luces para la web (`MAP_EDITS`):

- `i18n/index.ts`
- `i18n/locales/en/pin.ts`
- `i18n/locales/en/pinMenu.ts`
- `i18n/locales/en/wall.ts`
- `i18n/locales/es/pin.ts`
- `i18n/locales/es/pinMenu.ts`
- `i18n/locales/es/wall.ts`
- `keyboard/textEntry.ts`
- `lighting/lightSelection.ts`
- `lighting/segments.ts`
- `lighting/wallCarving.ts`
- `lighting/wallChanges.ts`
- `measure/auraArea.ts`
- `online/movement/movementWalls.ts`
- `packages/components/toolbar/tool-options-bar.scss`
- `pixi/lighting/LightInteraction.ts`
- `pixi/lighting/engine/SceneMaps.ts`
- `pixi/lighting/engine/TileCache.ts`
- `pixi/lighting/engine/types.ts`
- `pixi/lighting/lightEdits.ts`
- `pixi/lighting/lightingMenus.ts`
- `pixi/lighting/roomBucket.ts`
- `pixi/lighting/wallEdits.ts`
- `pixi/lighting/wallJoints.ts`
- `pixi/measure/AuraPlaces.ts`
- `pixi/measure/LiveMeasuring.ts`
- `pixi/measure/MeasureHandleInteraction.ts`
- `pixi/measure/MeasureInput.ts`
- `pixi/measure/MeasureRenderer.ts`
- `pixi/measurePartsVisibility.ts`
- `pixi/pinBadgeMarks.ts`
- `pixi/pinFace.ts`
- `pixi/vision/DoorPlacement.ts`
- `pixi/vision/WallPreview.ts`
- `styles/_main-rules.scss`
- `styles/_tokens.scss`
- `types.ts`
- `types/lightingTypes.ts`
- `types/pinIconPaths.ts`
- `types/pinIcons.ts`
- `types/wallTypes.ts`
- `types/widgetIcons.ts`
- `vision/lightReaches.ts`
- `vision/measureOrigin.ts`

## Reemplazos

Estas adaptaciones ocupan el lugar del archivo de Atlas con esa ruta para evitar importar toda su aplicación. Se editan en `atlas-shims/`, y el script los copia acá.

- `creatures/CreatureIndex.ts`
- `gameSystems/conditionEffects.ts`
- `i18n/locales/en/index.ts`
- `i18n/locales/es/index.ts`
- `initiative/movedThisTurn.ts`
- `keyboard/mapHotkeys.ts`
- `online/protocol/index.ts`
- `packages/components/toolbar/selectionMenuStyles.tsx`
- `pixi/pinMenu.ts`
- `pixi/pinSceneLevelMenu.ts`
- `pixi/pointer/mapLayers.ts`
- `platform/deviceBudgets.ts`
- `react/components/context-menu/AtlasContextMenu.tsx`
- `react/root/ContextMenuContext.tsx`
- `selection/selectionMenu.tsx`
- `services/sceneLinks.ts`
- `statblocks/resolve/fieldMeanings.ts`
- `storeFactory.ts`
- `stores/sceneObjectsSlice.ts`
- `stores/uiSlice.ts`
- `tools/pinNoteLink.ts`
- `types/collectionSettingsTypes.ts`
- `types/initiativeRulesTypes.ts`
- `types/systemPresetTypes.ts`
- `types/viewState.ts`
- `types/viewUIState.ts`
- `ui/notice.ts`

## Paquetes reemplazados

El código de esta carpeta importa estos paquetes, que acá no existen: en su lugar se usa nuestro archivo de `atlas-modules/`, que tiene solo lo que ese código nombra.

- `obsidian`
