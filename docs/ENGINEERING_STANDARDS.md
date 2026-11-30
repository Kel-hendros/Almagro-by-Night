# Engineering Standards

Este documento define los estándares de arquitectura y UI para mantener consistencia en todo el proyecto.

## 1) Arquitectura Frontend

### 1.1 App shell
- `index.html` contiene shell global (sidebar, contenedor principal, modales globales).
- `js/router.js` controla rutas y carga de fragments.
- No agregar lógica de feature en `router` más allá de inicialización.

### 1.2 Feature-first (vertical slices)
Cada feature debe vivir en su carpeta:

`js/features/<feature>/`
- `service.js`: acceso a Supabase / I/O.
- `view.js`: render y utilidades de presentación.
- `controller.js`: eventos, estado local de pantalla, orquestación.
- `index.js`: bootstrap + compatibilidad con router (`window.loadX`).

Regla: evitar archivos “todo en uno” con data + render + eventos mezclados.

## 2) HTML / Fragments

- Sin `onclick`, `onchange`, etc. inline.
- Usar `data-*` attributes para acciones de UI y bindear desde controller.
- Mantener fragments lo más declarativos posible (estructura, no lógica).

## 3) Sistema de diseño (tokens + componentes)

### 3.1 Tokens globales
Fuente de verdad: `css/theme-tokens.css`.

Tokens core mínimos:
- Fondos: `--color-bg-base`, `--color-bg-surface`, `--color-bg-raised`
- Texto: `--color-text-primary`, `--color-text-secondary`, `--color-text-muted`
- Bordes: `--color-border-subtle`, `--color-border-strong`
- Semánticos: `--color-accent`, `--color-accent-soft`, `--color-success`, `--color-warning`, `--color-danger`
- Decorativo: `--color-bg-decorative`
- Tipografía: `--app-font-body`, `--app-font-heading`

Compatibilidad:
- `--theme-*` se puede usar durante migración, pero todo código nuevo debe preferir `--color-*`.

### 3.2 Componentes UI compartidos
Definidos en `css/ui-components.css`:
- `.btn`, `.btn--primary`, `.btn--secondary`, `.btn--ghost`, `.btn--danger`
- `.btn-row`
- `.btn-icon`, `.btn-icon--danger`
- Tamaños y variantes de `.btn-icon`: `--md` (30px), `--lg` (36px), `--round`, `--plain` (sin borde), `--dashed` (acción que solo afecta a quien la toca, p. ej. una escucha previa). Estado activo: `.is-on` o `aria-pressed="true"`.
- `.app-switch` (+ `--success`): interruptor. Es un `<button role="switch" aria-checked>` con un `<span class="app-switch-knob">`.
- `.app-popover`: caja flotante. Se ubica desde JS con las variables `--popover-left` / `--popover-top`.
- `.abn-eq`: tres barritas animadas de "esto está sonando".

Tokens de elevación y tipografía (en `css/theme-tokens.css`): `--shadow-popover`, `--shadow-modal`, `--shadow-drag`, `--app-font-mono`.

Regla:
- Reutilizar componentes compartidos antes de crear variantes locales.
- Si una variante aparece en 2+ features, promoverla al layer shared.

Uso recomendado:
- `.btn*` para acciones textuales (crear, guardar, cancelar, navegar).
- `.btn-icon*` para acciones compactas con ícono (upload, reposition, edit, delete, close).

Do / Don’t:
- Do: agregar clases de feature encima del componente shared para ajustes locales (ej: `class="btn-icon cd-banner-btn"`).
- Do: dejar en CSS de feature solo overrides de layout/espaciado/estado específicos.
- Don’t: reimplementar base visual del botón en cada feature.
- Don’t: hardcodear colores si ya existe variante shared.

Regla de promoción:
- Si un patrón visual se repite en 2+ features, mover su estilo base a `css/ui-components.css`.
- Si en una feature se creó un “mini componente” que podría servir en otra (ej: icon actions de banner), convertirlo en variante shared en el mismo PR o en el siguiente.

### 3.3 Close buttons de modales
- Clase única: `.btn-modal-close` en `css/modal-close.css`.
- Debe usar tokens de theme (nunca colores hardcodeados).

### 3.4 Comportamiento de modales
- Fuente única para lógica de open/close: `js/features/shared/modal.js`.
- API estándar: `ABNShared.modal.createController({ overlay, closeButtons })`.
- Soporta de forma consistente:
- click en backdrop para cerrar
- tecla `Escape` para cerrar
- botones de cierre registrados por selector/elemento
- Regla: evitar volver a implementar listeners de overlay/cierre dentro de cada feature.
- Modales apilados: solo el de más arriba reacciona a `Escape` y al click de fondo, y ninguno reacciona mientras haya una confirmación, alerta o prompt encima. No hace falta manejarlo en cada feature.
- Para la hoja de personaje (`features/character-sheets/script.js`), usar `createSheetModalController(...)` como wrapper compatible sobre la API shared.
- En `features/character-sheets`, extraer subsistemas grandes a `features/character-sheets/modules/*.js` y dejar en `script.js` solo funciones-bridge de compatibilidad.

## 4) CSS Guidelines

- Evitar inline styles en HTML/JS (excepto valores dinámicos puntuales, e.g. `object-position`).
- Evitar variables legacy (`--color-cream`, `--color-red`, etc.) en código nuevo.
- Evitar hardcodes hex/rgba cuando exista token semántico equivalente.
- CSS de feature: solo estilos propios de la pantalla, no redefinir base components.

### 4.1 Global Document Screen (source of truth)

Objetivo: toda entidad “documento” (hoy: `note`, `recap`, `revelation`; mañana: `equipment`, `npc`, etc.) se renderiza en un único contenedor global reutilizable.

Fuente de verdad:
- Lógica: `features/shared/document-screen.js`
- Estilos base: `css/document-screen.css`

Contrato de uso:
- Abrir siempre mediante `ABNShared.documentScreen.open({...})`.
- Pasar `docType` explícito (`note`, `recap`, `revelation`, etc.) para variaciones por tipo.
- Reutilizar primitives globales para contenido/form.
- Los archivos (`document-archive`) funcionan como listado, búsqueda y punto de entrada; las mutaciones del documento ocurren dentro de la vista compartida y/o entrando al modo editar, no inline desde la card del archivo salvo una excepción documentada.
Primitives globales:
- `doc-view-body`, `doc-view-card`, `doc-markdown`
- `doc-form-body`, `doc-form-wrap`, `doc-form-group`, `doc-form-row`, `doc-form-input`, `doc-form-textarea`
- `doc-nav`, `doc-chip`, `doc-switch`

Reglas obligatorias:
- No definir estilos de lectura/edición de documentos dentro de CSS de feature (`character-sheets/style.css`, `chronicles.css`, etc.).
- No duplicar tipografía markdown (`h1/h2/h3/p/code/pre/lists`) por pantalla; se define una sola vez en `doc-markdown`.
- Si un `docType` necesita un comportamiento visual especial, agregarlo en `css/document-screen.css` scopeado por `data-doc-type` (ej: `.ds-overlay[data-doc-type="revelation"] ...`), no en CSS local.
- Los módulos de feature deben adaptarse al contrato del contenedor (data + acciones), no reinventar estructura visual base.

### 4.2 Global Note Screen (source of truth)

Objetivo: estandarizar apertura, lectura, edición y archivado de notas sin divergencias por contexto.

Fuente de verdad:
- Lógica shared: `features/shared/note-screen.js`
- Shell visual: `features/shared/document-screen.js`

Contrato de uso:
- Abrir lectura con `ABNShared.noteScreen.openViewer({...})`.
- Abrir creación/edición con `ABNShared.noteScreen.openForm({...})`.
- No crear viewers/forms alternativos en módulos de feature.

Responsabilidad shared:
- Render de vista y formulario de nota.
- Botonera global (cerrar, editar, eliminar, archivar, guardar/cancelar).
- Estado de guardado (`saving`) y deshabilitado de acciones.
- Render markdown en lectura.
- Toggle archivar/desarchivar sin cerrar la nota.
- Persistencia estándar de `chronicle_notes` por `persistence.type = "chronicle-note"`.

Responsabilidad de contexto:
- Listar/filtrar notas y abrir la seleccionada.
- Pasar `persistence` (`supabase`, `chronicleId`, `playerId`).
- Resolver navegación local (`sequence`, `onNavigate`) cuando aplique.
- Refrescar listas y controlar retorno local (`onSaved`, `onCancel`).

Regla de consistencia:
- Si una mejora aplica a notas en 2+ pantallas, se implementa en `note-screen`/`document-screen` y no en CSS/JS local de feature.

## 5) JavaScript Guidelines

- No colgar APIs nuevas en `window` salvo bootstrap requerido por router.
- Sanitizar contenido antes de `innerHTML` (`escapeHtml` / `renderMarkdown`).
- No duplicar queries: centralizar en `service.js`.
- Estado de pantalla en controller (objeto `state` local), no global disperso.

## 6) Estructura objetivo de CSS

`css/`
- `theme-tokens.css` (tokens globales)
- `styles.css` (app shell/base layout)
- `ui-components.css` (componentes shared)
- `modal-close.css` (close shared)
- `<feature>.css` (estilos de feature)

## 7) Checklist de PR

- [ ] No hay handlers inline en fragments tocados.
- [ ] Feature separada en `service/view/controller/index`.
- [ ] Sin hardcodes de color/fuente innecesarios.
- [ ] Usa componentes shared (`.btn*`, `.btn-modal-close`) cuando aplique.
- [ ] Mantiene compatibilidad con router y rutas actuales.
- [ ] No introduce duplicación de lógica con otra feature.

## 8) Character Sheets (Feature App)

- La hoja de personaje se considera una feature app y vive en `features/character-sheets/`.
- No usar rutas nuevas bajo `legacy/` para esta feature.
- Ruta canónica embebida: `features/character-sheets/index.html` (centralizada en `js/features/characters/sheet-host.js`).
- Mantener `features/character-sheets/script.js` como orquestador y mover lógica nueva a `features/character-sheets/modules/*.js`.
- Contrato de integración: cada módulo expone `configure()` + `init()` y APIs de dominio explícitas.
- Evitar acoples por globals ad-hoc (`window.openX`, `window.tmpState`, etc.). Integrar módulos vía dependencias inyectadas.
- Referencia operativa: `features/character-sheets/README.md`.

### 8.1 Dice UX rules (Character Sheets)

- Las acciones rápidas y tiradas derivadas de poderes de disciplina deben **preparar** el lanzador de dados (pooles, labels, modificador, dificultad), pero no ejecutar tirada automática.
- La tirada se ejecuta solo por acción explícita del usuario con el botón `Lanzar`.
- Dificultad variable:
  - Tiradas guardadas soportan `Variable`.
  - En poderes de disciplina, si `roll.difficulty_variable` existe, se considera variable.
  - Si `roll.difficulty` no es numérico, se considera variable.
  - Si no hay metadata de dificultad en `roll`, el fallback es variable (no `6` fijo).
- El prompt de dificultad variable debe ser reutilizable (módulo compartido dentro de la feature) y no duplicar implementación en cada subsistema.

## 9) Encounter Domain Rules

Referencia detallada: `docs/ENCOUNTERS_RULES.md`

Reglas base:

- Los encuentros están ligados a una Crónica activa (`currentChronicleId`), no se listan globalmente fuera de contexto.
- Los permisos de gestión (`create/update/status/archive`) dependen del rol en Crónica (narrador/creador), no de admin global.
- Los jugadores solo acceden a encuentros publicados (`in_game`) y controlan únicamente sus PJs asignados.
- Templates de PNJ, por defecto, son de owner (`user_id`) salvo implementación explícita de compartición.
- El guardado de encuentro debe contemplar concurrencia (ideal: `updated_at` u otro mecanismo de control de versión).
- Solo un encuentro `in_game` por crónica (partial unique index en DB + validación client-side).

### 9.1 Encounter–Sheet Bridge

Referencia técnica: `docs/encounter-bridge.md`

- La hoja de personaje (iframe) se sincroniza con el encuentro activo via `postMessage` + Supabase Realtime.
- Patrón de comunicación: bridge en parent escucha realtime y emite `CustomEvent` + `postMessage` al iframe.
- Nuevas interacciones hoja→encuentro (ej: Celeridad) siguen el patrón: iframe `postMessage` → parent handler → RPC a Supabase.
- Hooks de consumo de sangre (`beforeConsume`/`afterConsume`) permiten al blood tracker intervenir sin acoplar módulos.
- Ver secciones 10-11 en `ENCOUNTERS_RULES.md` para reglas funcionales completas.
