// Pantalla del mapa de encuentros nuevo. El mapa en sí lo dibuja y sincroniza el motor
// (map-engine/, expuesto como window.ABNMapEngine); acá está solo lo que lo rodea:
// cabecera, iniciativa, recursos y herramientas de la escena.
(function initMapSceneFeature(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const ENGINE_SRC = "map-engine/dist/abn-map-engine.js";

  const TOOL_HINTS = {
    laser: "Mové el puntero para señalar; con el botón apretado deja un trazo que se apaga solo. Los demás lo ven en vivo. El botón del medio hace lo mismo con cualquier herramienta.",
    move: "Arrastrá un token para moverlo, o el mapa vacío para elegir varios (Mayús suma); Suprimir borra lo elegido. Con el botón derecho se corre el mapa. Clic en una puerta para abrirla o cerrarla.",
    wall: "Clic pone una esquina y el siguiente el muro; con Mayús sigue de esquina en esquina. Doble clic termina, Escape deshace. Clic sobre un muro lo selecciona (Ctrl suma), arrastrá un extremo para moverlo y Suprimir lo borra. Mayús sobre un muro lo parte.",
    freeform: "Arrastrá para dibujar el muro a mano alzada: al soltar queda hecho de tramos rectos.",
    carve: "Arrastrá para excavar una sala en la roca; sobre otra sala, se abre hacia ella. Con Alt, rellena.",
    fill: "Arrastrá para rellenar: los muros de adentro se van y el borde queda cerrado. Con Alt, excava.",
    points: " Clic en cada esquina; doble clic, Enter o clic en la primera la cierra. Escape la deja.",
    door: "Arrastrá la puerta a través de una abertura o a lo largo de un muro. Un clic sobre un muro pone una de una casilla.",
    zone: "Clic en cada esquina de la zona; doble clic, Enter o clic en la primera la cierra, y Escape la deja. Las esquinas se pegan a los extremos de los muros (Alt las deja libres). Clic en la manija de una zona abre su panel, arrastrá una esquina para moverla y Suprimir borra la zona abierta.",
    light: "Hacé clic para colocar una luz o arrastrala para moverla. Con Mayús + clic elegís varias. Hacé clic en una de las elegidas para editarlas juntas. Ctrl/⌘ + D duplica la selección.",
    fog: "Pintá para tapar esa parte del mapa: los jugadores no la ven. Con Alt, destapa.",
    eraser: "Pintá para destapar esa parte del mapa. Con Alt, tapa.",
    fogRoom: " Clic dentro de una sala cerrada por muros.",
    fogCells: " Arrastrá sobre las casillas.",
    fogSquare: " Con Mayús, un cuadrado.",
    reveal: "Pintá para marcar esa parte del mapa como ya explorada: los jugadores la ven apagada, como algo que recuerdan.",
    forget: "Pintá para que los jugadores olviden esa parte del mapa: vuelve a quedar sin explorar.",
    ruler: "Arrastrá para medir de un punto a otro. Con clics, punto a punto: Espacio suma una esquina, Enter termina, Retroceso quita la última. Con Alt, sin ajustar a la grilla.",
    ranges: "Clic en un token o en un lugar muestra sus alcances alrededor; otro clic los pasa ahí y Escape los saca.",
    kept: " Lo medido queda en el mapa: arrastrá su marca para moverlo, clic en ella abre su panel y Suprimir lo borra.",
    area: "Arrastrá desde el origen para medir el área: se corta en los muros y cuenta los tokens que alcanza. Con Alt, sin ajustar a la grilla.",
    draw: "Arrastrá para dibujar. Con Mover, o con el lápiz sobre algo ya dibujado, un clic lo elige: se arrastra, se cambia de tamaño por sus manijas y Suprimir lo borra. Clic derecho abre su menú.",
    drawLine: "Arrastrá para una línea, o hacé clic punto a punto: Enter o doble clic termina, Escape la deja. Con Mayús, derecha.",
    drawText: "Hacé clic y escribí; Enter termina, Mayús+Enter baja de renglón. Doble clic en un texto lo vuelve a abrir.",
    drawStamp: "Clic para poner el símbolo elegido.",
    drawCells: "Arrastrá sobre las casillas para colorearlas.",
    drawEraser: "Pasá la goma por lo que quieras borrar.",
    pin: "Hacé clic en el mapa para crear un punto de interés (POI). Hacé clic en un POI para leer su nota, arrastralo para moverlo o usá el clic derecho para abrir su menú.",
    memoryNeeded: "Las zonas exploradas necesitan la iluminación dinámica: prendela en el menú de Iluminación.",
  };
  const PENDING_HINT = "Esta herramienta todavía no está conectada: por ahora el puntero mueve tokens.";
  /** Los tipos de luz que el motor ya sabe poner. */
  const LIGHT_KINDS = ["candle", "torch", "lantern", "magical", "darkness"];
  // La luz ambiental de cada hora del día, como en Atlas (lighting/timesOfDay.ts).
  const TIMES_OF_DAY = { day: 1, dusk: 0.5, night: 0.15, dark: 0 };

  /** Lo elegido en la barra: la herramienta y, de cada una, su modo y sus opciones. */
  const picked = {};
  /** "Ajustar" del modo salas: las esquinas caen en la grilla. */
  let roomSnap = false;
  // El imán fuera del modo salas (muros): prendido de entrada, como en Atlas.
  let lightingSnap = true;
  /** El radio del pincel de niebla, en píxeles del mapa (el de Atlas al empezar). */
  let fogBrush = 50;
  /** La última textura de la niebla de esta escena: elegir "Textura" la trae de vuelta. */
  let lastFogPicture = null;
  let fogLookTimer;
  /** El radio del pincel de zonas exploradas, en píxeles del mapa (el de Atlas al empezar). */
  let memoryBrush = 50;
  let toolbar = null;
  /** El narrador mira el mapa como lo ven los jugadores. */
  let playerPreview = false;
  let controlEvents;

  // Las capas de marcas que el narrador puede esconder (hoy solo las luces). Lo elegido se recuerda en
  // este navegador, aparte para armar la escena y para jugarla: en juego arrancan ocultas.
  const MAP_LAYERS = ["lights"];
  const LAYERS_KEY = "abn-map-layers";
  const inGame = () => el("map-scene-status")?.value === "in_game";
  const layerMode = () => (inGame() ? "game" : "design");
  function storedLayers() {
    try { return JSON.parse(localStorage.getItem(LAYERS_KEY)) || {}; } catch { return {}; }
  }
  function layerShown(id) {
    const hidden = storedLayers()[layerMode()];
    return Array.isArray(hidden) ? !hidden.includes(id) : layerMode() !== "game";
  }
  function setLayers(ids, shown) {
    const hidden = new Set(MAP_LAYERS.filter((id) => !layerShown(id)));
    for (const id of ids) shown ? hidden.delete(id) : hidden.add(id);
    try { localStorage.setItem(LAYERS_KEY, JSON.stringify({ ...storedLayers(), [layerMode()]: [...hidden] })); } catch { /* sin almacenamiento: vale hasta recargar */ }
    layersChanged();
  }
  function layersChanged() {
    if (!layerShown("lights")) ns.lightPanel?.show(null);
    current?.view.refreshLayers();
    toolbar?.refresh();
  }
  /** Lo que está abierto: la vista del motor y su conexión con la escena guardada. */
  let current = null;
  /** La alineación de grilla abierta, si hay. */
  let alignment = null;
  let toolHint = "";
  let alignmentState = null;
  let savingAlignment = false;
  /** Cada init pisa al anterior: lo que llega tarde de uno viejo se descarta. */
  let generation = 0;

  const el = (id) => document.getElementById(id);

  function loadEngine() {
    if (global.ABNMapEngine) return Promise.resolve();
    if (!ns.enginePromise) {
      ns.enginePromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = ENGINE_SRC;
        script.onload = resolve;
        script.onerror = () => {
          ns.enginePromise = null;
          reject(new Error("map-engine no cargó"));
        };
        document.head.appendChild(script);
      });
    }
    return ns.enginePromise;
  }

  // El menú que piden las herramientas del mapa (el de la niebla, el de un token, con clic derecho).
  let contextMenuClosed = null;
  /** Los submenús abiertos, del de más afuera al de más adentro: cada uno al lado de la fila que lo abrió. */
  let contextSubmenus = [];
  /** Lo que el puntero dejó pendiente al pasar por una fila: abrir su submenú, o cerrar el que estaba abierto. */
  let contextHoverTimer = null;
  /** Lo que tarda un submenú en abrirse bajo el puntero (el de Radix, que usa Atlas). */
  const SUBMENU_DELAY_MS = 100;
  /** Lo que tarda en cerrarse cuando el puntero pasa a otra fila: da tiempo a cruzar en diagonal hasta él. */
  const SUBMENU_GRACE_MS = 300;
  /** A cuánto queda un submenú de su fila, y cuánto sube para que su primera fila quede a la altura de ella (`FittedSubmenu` de Atlas). */
  const SUBMENU_SIDE_OFFSET = 4;
  const SUBMENU_ALIGN_OFFSET = -4;
  const MENU_WINDOW_PADDING = 8;

  function cancelContextHover() {
    if (contextHoverTimer !== null) global.clearTimeout(contextHoverTimer);
    contextHoverTimer = null;
  }

  /** Cierra los submenús desde el nivel `depth` (1 es el primero al lado del menú). */
  function closeContextSubmenus(depth) {
    while (contextSubmenus.length >= depth && contextSubmenus.length > 0) {
      const sub = contextSubmenus.pop();
      sub.unfollow?.();
      sub.trigger.setAttribute("aria-expanded", "false");
      delete sub.trigger.dataset.state;
      sub.node.remove();
    }
  }

  let refreshContextMenu = null;

  function closeContextMenu() {
    refreshContextMenu = null;
    cancelContextHover();
    closeContextSubmenus(1);
    const menu = el("map-scene-context-menu");
    if (menu) {
      menu.classList.add("hidden");
      menu.replaceChildren();
    }
    const closed = contextMenuClosed;
    contextMenuClosed = null;
    closed?.();
    return !!closed;
  }

  /** El − valor + de una fila (`Stepper` de AtlasContextMenu): los botones son para el puntero. */
  function contextMenuStepper(stepper) {
    const ui = ns.atlasControls;
    const node = ui.element("span", "atlas-ctx-stepper");
    const button = (icon, enabled, step) => {
      const made = ui.element("button", "atlas-ctx-stepper__button");
      made.type = "button";
      made.tabIndex = -1;
      made.setAttribute("aria-hidden", "true");
      made.disabled = !enabled;
      const holder = ui.element("span", "atlas-ctx-icon");
      holder.append(ui.icon(icon));
      made.append(holder);
      made.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        step();
      });
      return made;
    };
    node.append(
      button("minus", stepper.canDecrement, stepper.onDecrement),
      ui.element("span", "atlas-ctx-stepper__value", stepper.value),
      button("plus", true, stepper.onIncrement),
    );
    return node;
  }

  /** Una fila del menú, con el marcado de AtlasContextMenu: su ícono, su texto y, al final, su valor, su tilde o su flecha. */
  function contextMenuRow(entry, depth) {
    const ui = ns.atlasControls;
    // Una fila que no es una opción: la línea entre dos grupos.
    if (entry.type === "custom") {
      const line = ui.element("div", "atlas-ctx-separator");
      line.setAttribute("role", "separator");
      return line;
    }
    // Una fila con − y + lleva botones adentro: no puede ser ella misma un botón.
    const row = ui.element(entry.stepper ? "div" : "button", `atlas-ctx-item${entry.destructive ? " atlas-ctx-item--destructive" : ""}${entry.type === "submenu" ? " atlas-ctx-submenu-trigger" : ""}`);
    if (entry.stepper) row.tabIndex = 0;
    else row.type = "button";
    row.setAttribute("role", entry.checked === undefined ? "menuitem" : "menuitemcheckbox");
    if (entry.checked !== undefined) row.setAttribute("aria-checked", entry.indeterminate ? "mixed" : String(entry.checked));
    if (entry.disabled) {
      row.dataset.disabled = "";
      row.setAttribute("aria-disabled", "true");
    }
    const leading = ui.element("span", "atlas-ctx-item__leading");
    if (entry.swatch) {
      const dot = ui.element("span", "atlas-tool-bar__dot map-scene__dot");
      dot.style.setProperty("--map-scene-dot", entry.swatch);
      leading.append(dot);
    } else if (entry.icon) {
      const holder = ui.element("span", "atlas-ctx-icon");
      holder.append(ui.icon(entry.icon));
      leading.append(holder);
    } else leading.append(ui.element("span", "atlas-ctx-icon-spacer"));
    leading.append(ui.element("span", "atlas-ctx-item__label", entry.label));
    row.append(leading);
    if (entry.detail !== undefined) row.append(ui.element("span", "atlas-ctx-item__detail", entry.detail));
    let mark = entry.type === "submenu" ? "chevron-right" : null;
    if (entry.checked !== undefined) {
      mark = "check";
      if (entry.keepOpen) mark = entry.indeterminate ? "square-minus" : entry.checked ? "square-check" : "square";
    }
    if (mark || entry.stepper) {
      const trailing = ui.element("span", "atlas-ctx-item__trailing");
      if (entry.stepper) trailing.append(contextMenuStepper(entry.stepper));
      if (mark) {
        const holder = ui.element("span", `atlas-ctx-icon${mark === "check" ? " atlas-ctx-item__check" : ""}`);
        if (mark === "check") holder.dataset.state = entry.checked ? "checked" : "unchecked";
        if (mark.startsWith("square")) holder.classList.add("map-scene__checkbox");
        holder.append(ui.icon(mark));
        trailing.append(holder);
      }
      row.append(trailing);
    }
    // Como Radix en Atlas: la fila bajo el puntero o con el foco se ilumina.
    row.addEventListener("pointerenter", () => {
      row.focus({ preventScroll: true });
      contextRowPointed(row, entry, depth);
    });
    row.addEventListener("focus", () => (row.dataset.highlighted = ""));
    row.addEventListener("blur", () => delete row.dataset.highlighted);
    if (entry.stepper) {
      // Las teclas + y - cambian el valor de la fila que tiene el foco (`stepperKeys` de Atlas).
      row.addEventListener("keydown", (event) => {
        if (event.key === "+" || event.key === "=") entry.stepper.onIncrement();
        else if (event.key === "-" && entry.stepper.canDecrement) entry.stepper.onDecrement();
        else return;
        event.preventDefault();
        event.stopPropagation();
      });
    }
    if (entry.type !== "submenu") {
      row.addEventListener("click", () => {
        if (entry.disabled) return;
        if (!entry.keepOpen) closeContextMenu();
        entry.onClick();
      });
    } else {
      row.setAttribute("aria-haspopup", "menu");
      row.setAttribute("aria-expanded", "false");
      row.addEventListener("click", () => {
        cancelContextHover();
        openContextSubmenu(row, entry, depth + 1);
      });
      row.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight") return;
        event.preventDefault();
        event.stopPropagation();
        openContextSubmenu(row, entry, depth + 1).querySelector(MENU_ROWS)?.focus({ preventScroll: true });
      });
    }
    return row;
  }

  /** Las filas a las que llegan las flechas: las que se pueden elegir. */
  const MENU_ROWS = ".atlas-ctx-item:not([data-disabled]):not([hidden])";

  /** El submenú que abrió esa fila, si está abierto. */
  const contextSubmenuOf = (row) => contextSubmenus.find((sub) => sub.trigger === row);

  /**
   * El puntero llegó a una fila del nivel `depth`. Como en Atlas (Radix): si abre un submenú, se
   * abre enseguida; si no, se cierra el que hubiera abierto al lado.
   */
  function contextRowPointed(row, entry, depth) {
    cancelContextHover();
    if (contextSubmenuOf(row)) return;
    const opens = entry.type === "submenu";
    if (!opens && contextSubmenus.length <= depth) return;
    contextHoverTimer = global.setTimeout(() => {
      contextHoverTimer = null;
      if (opens) openContextSubmenu(row, entry, depth + 1);
      else closeContextSubmenus(depth + 1);
    }, opens && contextSubmenus.length <= depth ? SUBMENU_DELAY_MS : SUBMENU_GRACE_MS);
  }

  /** Pone un submenú al lado de su fila; del otro lado si no entra, y sin salirse de la ventana. */
  function placeContextSubmenu(node, trigger) {
    const row = trigger.getBoundingClientRect();
    const fits = row.right + SUBMENU_SIDE_OFFSET + node.offsetWidth <= global.innerWidth - MENU_WINDOW_PADDING;
    const x = fits ? row.right + SUBMENU_SIDE_OFFSET : row.left - SUBMENU_SIDE_OFFSET - node.offsetWidth;
    const y = Math.min(row.top + SUBMENU_ALIGN_OFFSET, global.innerHeight - node.offsetHeight - MENU_WINDOW_PADDING);
    node.style.setProperty("--map-scene-menu-x", `${Math.max(MENU_WINDOW_PADDING, x)}px`);
    node.style.setProperty("--map-scene-menu-y", `${Math.max(MENU_WINDOW_PADDING, y)}px`);
  }

  /**
   * Abre el submenú de una fila, en el nivel `depth`, al lado de ella. Si sus filas las da una
   * función, se leen de nuevo cada vez que avisa de un cambio, y el foco queda en la fila en que estaba.
   */
  function openContextSubmenu(trigger, entry, depth) {
    const open = contextSubmenuOf(trigger);
    if (open) return open.node;
    closeContextSubmenus(depth);
    const node = document.createElement("div");
    node.className = "atlas-ctx-menu map-scene__ctx";
    node.setAttribute("role", "menu");
    const draw = () => {
      const focused = [...node.children].indexOf(document.activeElement);
      closeContextSubmenus(depth + 1);
      const children = typeof entry.children === "function" ? entry.children() : entry.children;
      node.replaceChildren(...children.map((child) => contextMenuRow(child, depth)));
      ns.atlasControls.drawIcons();
      placeContextSubmenu(node, trigger);
      if (focused >= 0) node.children[focused]?.focus({ preventScroll: true });
    };
    node.addEventListener("pointerenter", cancelContextHover);
    node.addEventListener("keydown", (event) => contextMenuKeys(event, node, depth));
    el("map-scene-context-menu").parentNode.append(node);
    draw();
    const unfollow = typeof entry.children === "function" && entry.subscribe ? entry.subscribe(() => {
      refreshContextMenu?.();
      draw();
    }) : null;
    trigger.setAttribute("aria-expanded", "true");
    trigger.dataset.state = "open";
    contextSubmenus.push({ node, trigger, unfollow });
    return node;
  }

  /** Las flechas recorren las filas de un menú; la izquierda cierra un submenú y vuelve a su fila. */
  function contextMenuKeys(event, node, depth) {
    const rows = [...node.querySelectorAll(`:scope > ${MENU_ROWS}`)];
    const at = rows.indexOf(document.activeElement);
    const target = {
      ArrowDown: rows[(at + 1) % rows.length],
      ArrowUp: rows[(at - 1 + rows.length) % rows.length],
      Home: rows[0],
      End: rows[rows.length - 1],
    }[event.key];
    if (target) {
      cancelContextHover();
      closeContextSubmenus(depth + 1);
      target.focus({ preventScroll: true });
    } else if (event.key === "ArrowLeft" && depth > 0) {
      const trigger = contextSubmenus[depth - 1]?.trigger;
      closeContextSubmenus(depth);
      trigger?.focus({ preventScroll: true });
    } else if ((event.key === "Enter" || event.key === " ") && document.activeElement?.matches?.("div.atlas-ctx-item")) {
      // Una fila con − y + no es un botón: Enter la elige igual.
      document.activeElement.click();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function openContextMenu(entries, position, closed) {
    const menu = el("map-scene-context-menu");
    if (!menu || entries.length === 0) return false;
    closeContextMenu();
    menu.append(...entries.map((entry) => contextMenuRow(entry, 0)));
    menu.onkeydown = (event) => contextMenuKeys(event, menu, 0);
    ns.atlasControls.drawIcons();
    menu.classList.remove("hidden");
    refreshContextMenu = () => {
      entries.forEach((entry, index) => {
        if (entry.visible) menu.children[index].hidden = !entry.visible();
      });
      // Donde se hizo clic, sin salirse de la ventana.
      const x = Math.max(0, Math.min(position.x, global.innerWidth - menu.offsetWidth - 8));
      const y = Math.max(0, Math.min(position.y, global.innerHeight - menu.offsetHeight - 8));
      menu.style.setProperty("--map-scene-menu-x", `${x}px`);
      menu.style.setProperty("--map-scene-menu-y", `${y}px`);
    };
    refreshContextMenu();
    contextMenuClosed = closed;
    menu.querySelector(MENU_ROWS)?.focus({ preventScroll: true });
    return true;
  }

  function setMessage(text, isError) {
    const message = el("map-scene-message");
    if (!message) return;
    clearTimeout(message.clear);
    message.textContent = text || "";
    if (text) message.clear = setTimeout(() => { message.textContent = ""; }, isError ? 6400 : 2900);
    message.classList.toggle("map-scene__message--error", !!isError);
  }

  function showEmpty(text) {
    el("map-scene-empty").textContent = text;
    el("map-scene-empty").classList.remove("hidden");
    el("map-scene-canvas").classList.add("hidden");
    el("map-scene-status").classList.add("hidden");
    showBars(false);
  }

  /** La herramienta del motor que corresponde a lo elegido en la barra; null si esa función todavía no está conectada. */
  function engineTool() {
    if (picked.tool === "move") return picked.moveMode === "laser" ? "laser" : "move";
    if (picked.tool === "fog") return "fog";
    if (picked.tool === "draw") return "draw";
    if (picked.tool === "measure") return "measure";
    if (picked.tool === "pin") return "pin";
    if (picked.tool !== "lighting") return null;
    if (picked.lightingMode === "draw") return "wall";
    if (picked.lightingMode === "rooms") return "room";
    if (picked.lightingMode === "place-light") return LIGHT_KINDS.includes(picked.lightKind) ? "light" : null;
    if (picked.lightingMode === "light-zone") return "zone";
    // Como en Atlas: lo explorado se edita a mano solo en una escena iluminada.
    if (picked.lightingMode === "explored-memory") return lighting()?.enabled ? "memory" : null;
    return null;
  }

  function usesSpatialRuler(tool) {
    return tool === "measure" && (playerPreview || picked.measureMode === "ruler");
  }

  /** Pasa al motor lo elegido en la barra y la muestra. */
  function applyTool() {
    if (!current || current.freeCamera) return;
    const tool = engineTool();
    if (LIGHT_KINDS.includes(picked.lightKind)) current.view.setLightKind(picked.lightKind);
    if (tool === "wall") current.view.setWallDraw(picked.wallDraw === "freeform" ? "freeform" : "point-to-point");
    if (tool === "room") current.view.setRoomChoice({ action: picked.roomAction, shape: picked.roomShape, snap: roomSnap });
    current.view.setLightingSnap(lightingSnap);
    if (tool === "fog") current.view.setFogChoice(fogChoice());
    if (tool === "memory") current.view.setMemoryChoice(memoryChoice());
    if (tool === "measure" && !playerPreview) current.view.setMeasureMode(picked.measureMode);
    if (tool === "draw") current.view.setDrawTool({ mode: picked.drawMode });
    if (tool && tool !== "move" && !usesSpatialRuler(tool)) current.flatCamera?.();
    current.view.setTool(tool || "move");
    toolbar?.refresh();
    let hint = PENDING_HINT;
    if (tool === "wall" && picked.wallDraw === "freeform") hint = TOOL_HINTS.freeform;
    else if (tool === "room" && picked.roomShape === "bucket" && picked.roomAction !== "door") {
      hint = "Hacé clic o arrastrá sobre el piso para " + (picked.roomAction === "fill" ? "rellenar" : "excavar") + " hasta los muros de la imagen. Con Alt usás solo el pincel.";
    }
    else if (tool === "room") hint = TOOL_HINTS[picked.roomAction] + (picked.roomAction !== "door" && picked.roomShape === "polygon" ? TOOL_HINTS.points : "");
    else if (tool === "fog") {
      const extra = { polygon: TOOL_HINTS.points, room: TOOL_HINTS.fogRoom, cells: TOOL_HINTS.fogCells, rectangle: TOOL_HINTS.fogSquare };
      hint = TOOL_HINTS[picked.fogMode] + (extra[picked.fogShape] || "");
    } else if (tool === "memory") hint = TOOL_HINTS[picked.memoryAction];
    else if (tool === "measure") hint = (TOOL_HINTS[picked.measureMode] ?? TOOL_HINTS.area) + (current.view.measureTool.keep ? TOOL_HINTS.kept : "");
    else if (tool === "draw") hint = { line: TOOL_HINTS.drawLine, text: TOOL_HINTS.drawText, stamp: TOOL_HINTS.drawStamp, cells: TOOL_HINTS.drawCells, eraser: TOOL_HINTS.drawEraser }[picked.drawMode] ?? TOOL_HINTS.draw;
    else if (tool) hint = TOOL_HINTS[tool];
    else if (picked.tool === "lighting" && picked.lightingMode === "explored-memory") hint = TOOL_HINTS.memoryNeeded;
    if (tool === "move" && current.hasVolume) {
      hint = "Arrastrá con el derecho para desplazar el tablero. Mayús + derecho orbita. Con la rueda te acercás hasta entrar en primera persona. WASD desplaza la cámara, Q baja, E sube y Escape vuelve al tablero.";
    }
    toolHint = current.scene?.role === "narrator" ? hint : "";
  }

  /** Donde este equipo guarda el color y el tamaño de su láser: en Atlas van en los ajustes del narrador, para todos sus mapas. */
  const LASER_KEY = "abn-map-laser";
  const FOG_OPACITY_KEY = "abn-map-fog-opacity";

  function savedLaser() {
    try {
      return JSON.parse(localStorage.getItem(LASER_KEY)) || {};
    } catch {
      return {};
    }
  }

  function changeLaser(changes) {
    if (!current) return;
    current.view.setLaserLook(changes);
    localStorage.setItem(LASER_KEY, JSON.stringify(current.view.laserLook));
    toolbar?.refresh();
  }

  // --- El menú "Más" de la niebla (`MoreMenu` y `FogLookSection` de Atlas) ---

  /** La opacidad de la niebla para el narrador queda en el equipo, como en Atlas. */
  function savedFogOpacity() {
    const saved = Number(localStorage.getItem(FOG_OPACITY_KEY));
    return saved > 0 ? saved : undefined;
  }

  const fogLook = () => current?.view.fogLook ?? { kind: "plain" };

  /** Las texturas de la niebla que trae la aplicación (`images/map-fog/`). La escena guarda `texture:<nombre>`. */
  const FOG_TEXTURES = ["humo", "nubes", "bruma", "pergamino", "cemento", "tinieblas"];
  const fogTextureUrl = (name) => new URL(`images/map-fog/${name}.jpg`, document.baseURI).href;
  const fogTextureOf = (look) => (look.kind === "picture" && look.path.startsWith("texture:") ? look.path.slice(8) : null);

  /** De dónde lee el mapa la imagen de la niebla que guarda la escena. */
  function fogPictureUrl(path) {
    const name = path.startsWith("texture:") ? path.slice(8) : null;
    return name && FOG_TEXTURES.includes(name) ? fogTextureUrl(name) : path;
  }

  /** La niebla con una textura, del tamaño que ya tenía la anterior. */
  function texturedFog(name) {
    const before = fogLook();
    const scale = before.kind === "picture" && before.fit.mode === "tile" ? before.fit.scale : 1;
    return { kind: "picture", path: `texture:${name}`, fit: { mode: "tile", scale } };
  }

  /** Cambia el aspecto de la niebla ya, y lo guarda en la escena cuando se deja de cambiar. */
  function setFogLook(look) {
    const open = current;
    if (!open) return;
    if (look.kind === "picture") lastFogPicture = look;
    open.view.setFogLook(look);
    toolbar?.refresh();
    clearTimeout(fogLookTimer);
    fogLookTimer = setTimeout(() => {
      open.scene.updateScene({ fogLook: look }).catch((error) => {
        console.error("map-scene: no se pudo guardar el aspecto de la niebla", error);
        if (current === open) setMessage("No se pudo guardar el aspecto de la niebla.", true);
      });
    }, 400);
  }

  function fogValue(id) {
    const look = fogLook();
    if (id === "fog.look") return look.kind;
    if (id === "fog.texture") return fogTextureOf(look);
    if (id === "fog.tileSize") return look.kind === "picture" && look.fit.mode === "tile" ? Math.round(look.fit.scale * 100) : 100;
    if (id === "fog.gmOpacity") return Math.round((current?.view.gmFogOpacity ?? 0.5) * 100);
    if (id === "fog.snap") return current?.view.fogSnap ?? true;
    if (id === "fog.constrain") return !!current?.view.fogConstrain;
    return null;
  }

  function changeFog(id, value) {
    const view = current?.view;
    if (!view) return;
    const look = fogLook();
    if (id === "fog.look") {
      if (value === "plain") setFogLook({ kind: "plain" });
      // La última textura queda a mano: volver a "Textura" la trae; sin ninguna, la primera.
      else setFogLook(lastFogPicture ?? texturedFog(FOG_TEXTURES[0]));
    } else if (id === "fog.texture") setFogLook(texturedFog(value));
    else if (id === "fog.tileSize" && look.kind === "picture") {
      setFogLook({ ...look, fit: { mode: "tile", scale: value / 100 } });
    } else if (id === "fog.gmOpacity") {
      view.setGmFogOpacity(value / 100);
      localStorage.setItem(FOG_OPACITY_KEY, String(view.gmFogOpacity));
    } else if (id === "fog.snap") view.setFogSnap(!!value);
    else if (id === "fog.constrain") view.setFogConstrain(!!value);
  }

  function hideRooms() {
    const result = current?.view.hideRooms();
    if (!result) return;
    if (result.rooms === 0) setMessage("No se encontraron salas.");
    else if (result.hidden === 0) setMessage("Todas las salas ya están ocultas.");
    else setMessage(result.hidden === 1 ? "1 sala oculta." : `${result.hidden} salas ocultas.`);
  }

  /** Por qué un botón de la barra no se puede usar ahora. */
  function menuHint(id) {
    return id === "fog.brushSize" ? "Solo el pincel tiene tamaño" : null;
  }

  /** Cómo se lee el valor de un deslizador, si no es su número. El pincel, en casillas: los píxeles no dicen nada en la mesa. */
  function menuFormat(id, value) {
    if (id !== "fog.brushSize") return null;
    const grid = current?.view.store.getState().grid;
    const cell = grid && grid.type !== "none" && grid.size > 0 ? grid.size : 0;
    if (!cell) return "";
    const count = Math.round((20 * value) / cell) / 10;
    return `${count} ${count === 1 ? "casilla" : "casillas"}`;
  }

  function fogChoice() {
    return { erase: picked.fogMode === "eraser", shape: picked.fogShape, brushSize: fogBrush };
  }

  function memoryChoice() {
    return { mode: picked.memoryAction, shape: picked.memoryShape, brushSize: memoryBrush };
  }

  function choose(changes) {
    if (!current?.scene) return;
    if (playerPreview || current.scene.role !== "narrator") {
      if (!["move", "measure"].includes(changes.tool)) return;
      changes = { tool: changes.tool, moveMode: "move", measureMode: "ruler" };
    }
    if (changes.roomShape === "bucket" && !current.view.hasBackground) {
      setMessage("Cargá una imagen de fondo para detectar los muros con el cubo.", true);
      return;
    }
    Object.assign(picked, changes);
    applyTool();
  }

  function resetTools() {
    Object.assign(picked, ns.toolbarCatalog.defaults);
    applyTool();
  }

  const WEATHER_ROWS = ["lighting.windDirection", "lighting.windSpeed", "lighting.weatherDensity"];

  function lighting() {
    return current?.view.store.getState().lighting;
  }

  /**
   * Lo que muestra un botón o una fila de la barra del lápiz, `draw.<campo>` o `draw.<campo>.<opción>`:
   * si está prendido o es la opción elegida. Sale del estilo de lo dibujado que está elegido y, si no
   * hay, del lápiz (`shownStyle` de Atlas).
   */
  function drawValue(id) {
    const view = current?.view;
    if (!view) return null;
    const [, field, option] = id.split(".");
    const tool = view.drawTool;
    if (field === "cellsLayer") return tool.cellsLayer === "map";
    if (field === "cellsFill") return !tool.cellsUnfill;
    if (field === "cellsUnfill") return tool.cellsUnfill;
    if (field === "eraseWhole") return tool.eraseWhole;
    if (field === "clear") return false;
    const shown = view.drawStyle[field];
    if (option === undefined) return field === "layer" ? shown === "map" : shown === true;
    return shown === (option === "none" ? null : option);
  }

  /** Se prendió o se apagó un interruptor de la barra del lápiz. */
  function changeDraw(id, value) {
    const view = current?.view;
    if (!view) return;
    const field = id.split(".")[1];
    if (field === "cellsLayer") view.setDrawTool({ cellsLayer: value ? "map" : "above" });
    else if (field === "cellsFill") view.setDrawTool({ cellsUnfill: false });
    else if (field === "cellsUnfill") view.setDrawTool({ cellsUnfill: true });
    else if (field === "eraseWhole") view.setDrawTool({ eraseWhole: !!value });
    else if (field === "layer") view.pickDrawStyle("layer", value ? "map" : "above");
    else view.pickDrawStyle(field, !!value);
  }

  /** Se eligió una opción de un menú de la barra del lápiz. */
  function pickDraw(id) {
    const view = current?.view;
    if (!view) return;
    const [, field, option] = id.split(".");
    if (field === "clear") view.clearDrawings(option);
    else view.pickDrawStyle(field, option === "none" ? null : option);
  }

  /** Las secciones de un menú que no está escrito en el catálogo: los símbolos del sello, en sus grupos. */
  function barMenu(id) {
    if (id !== "draw.icon" || !current) return [];
    return current.view.stampIcons.map((group) => ({
      title: group.name,
      rows: group.icons.map((icon) => ({ item: `draw.icon.${icon.id}`, label: icon.name, path: icon.path, ready: true })),
    }));
  }

  // Si un token que se arrastra muestra cuánto se movió: de cada uno, en su navegador (`dragDistance` de los ajustes de Atlas).
  const DRAG_DISTANCE_KEY = "abn-map-drag-distance";

  /** El valor de una fila de la barra o del menú de la regla (`MeasureToolBar` y `MeasureToolGroup` de Atlas). */
  function measureValue(id) {
    const view = current?.view;
    if (!view) return null;
    const tool = view.measureTool;
    if (id === "measure.keep") return tool.keep;
    if (id === "measure.players") return tool.players;
    if (id === "measure.snap") return view.measureSnap;
    if (id === "measure.dragDistance") return view.showsDragDistance ? "always" : "never";
    if (id.startsWith("measure.color.")) return (tool.color ?? "default") === id.slice("measure.color.".length);
    return null;
  }

  function changeMeasure(id, value) {
    const view = current?.view;
    if (!view) return;
    if (id === "measure.keep") view.setMeasureTool({ keep: !!value });
    else if (id === "measure.players") view.setMeasureTool({ players: !!value });
    else if (id === "measure.snap") view.setMeasureSnap(!!value);
    else if (id === "measure.dragDistance") {
      view.setShowsDragDistance(value !== "never");
      localStorage.setItem(DRAG_DISTANCE_KEY, value);
    }
    applyTool();
  }

  /** El valor de una fila de los menús de la barra. */
  function menuValue(id) {
    if (id === "layers.any") return MAP_LAYERS.some(layerShown);
    if (id.startsWith("layers.")) return layerShown(id.slice(7));
    if (id.startsWith("draw.")) return drawValue(id);
    if (id.startsWith("measure.")) return measureValue(id);
    if (id === "lighting.snap") return picked.lightingMode === "rooms" ? roomSnap : lightingSnap;
    if (id === "move.select") return picked.tool === "move" && picked.moveMode !== "laser";
    if (id === "move.laser") return picked.tool === "move" && picked.moveMode === "laser";
    if (id === "move.snap") return current?.view.selectSnap ?? true;
    if (id === "move.laserColour") return current?.view.laserLook.color;
    if (id === "move.laserSize") return current?.view.laserLook.size;
    if (id === "move.lasso") return current?.view.selectionMode === "lasso";
    if (id === "move.selectMore") return !!current?.view.selectMore;
    if (id === "rooms.brushSize") return current?.view.roomBrush.size;
    if (id === "rooms.bucketRadius") return current?.view.roomBrush.bucketRadius;
    if (id === "rooms.bucketSensitivity") return current?.view.roomBrush.bucketSensitivity;
    if (id === "rooms.stabilize") return !!current?.view.roomBrush.stabilize;
    if (id === "fog.brushSize") return fogBrush;
    if (id.startsWith("fog.")) return fogValue(id);
    if (id === "memory.brushSize") return memoryBrush;
    const light = lighting();
    if (!light) return null;
    if (id === "lighting.dynamic") return light.enabled;
    if (id === "lighting.ambient") return Math.round(light.ambient * 100);
    if (id === "lighting.timeOfDay") return Object.keys(TIMES_OF_DAY).find((time) => TIMES_OF_DAY[time] === light.ambient) ?? null;
    if (id === "lighting.ambientColour") return light.ambientColor ?? "#ffffff";
    // Sin clima, los deslizadores muestran lo que tendría uno nuevo (`WEATHER_START` de Atlas).
    const weather = current.view.store.getState().weather;
    const shown = weather ?? global.ABNMapEngine.WEATHER_START;
    if (id === "lighting.weather") return weather?.kind ?? "none";
    if (id === "lighting.windDirection") return Math.round(shown.direction / 5) * 5;
    if (id === "lighting.windSpeed") return Math.round(shown.speed * 100);
    if (id === "lighting.weatherDensity") return Math.round(shown.density * 100);
    return null;
  }

  function changeMenu(id, value) {
    if (id.startsWith("layers.")) return setLayers([id.slice(7)], !!value);
    if (id.startsWith("draw.")) changeDraw(id, value);
    else if (id.startsWith("measure.")) changeMeasure(id, value);
    else if (id === "move.lasso") current?.view.setSelectionMode(value ? "lasso" : "box");
    else if (id === "move.selectMore") current?.view.setSelectMore(!!value);
    else if (id === "move.snap") {
      current?.view.setSelectSnap(!!value);
      toolbar?.refresh();
    } else if (id === "move.laserColour") changeLaser({ color: value });
    else if (id === "move.laserSize") changeLaser({ size: value });
    else if (id === "lighting.snap") {
      // Como en Atlas, el imán es otro en el modo salas (la grilla) que en los demás (los extremos de los muros).
      if (picked.lightingMode === "rooms") roomSnap = !!value;
      else lightingSnap = !!value;
      applyTool();
    } else if (id === "rooms.brushSize") current?.view.setRoomBrush({ size: value });
    else if (id === "rooms.bucketRadius") current?.view.setRoomBrush({ bucketRadius: value });
    else if (id === "rooms.bucketSensitivity") current?.view.setRoomBrush({ bucketSensitivity: value });
    else if (id === "rooms.stabilize") {
      current?.view.setRoomBrush({ stabilize: !!value });
      toolbar?.refresh();
    } else if (id === "fog.brushSize") {
      fogBrush = value;
      current?.view.setFogChoice(fogChoice());
    } else if (id.startsWith("fog.")) {
      changeFog(id, value);
      toolbar?.refresh();
    } else if (id === "memory.brushSize") {
      memoryBrush = value;
      current?.view.setMemoryChoice(memoryChoice());
    } else if (id === "lighting.dynamic") changeLighting({ enabled: value });
    else if (id === "lighting.ambient") changeLighting({ ambient: value / 100 });
    else if (id === "lighting.timeOfDay") changeLighting({ ambient: TIMES_OF_DAY[value] });
    else if (id === "lighting.ambientColour") changeLighting({ ambientColor: value });
    else if (id === "lighting.weather") changeWeather(value === "none" ? null : { kind: value });
    else if (id === "lighting.windDirection") changeWeather({ direction: value });
    else if (id === "lighting.windSpeed") changeWeather({ speed: value / 100 });
    else if (id === "lighting.weatherDensity") changeWeather({ density: value / 100 });
  }

  async function forgetAll() {
    const open = current;
    if (open?.scene?.role !== "narrator" || playerPreview || open.forgetting || !lighting()?.enabled) return;
    open.forgetting = true;
    try {
      const ok = await global.ABNShared.modal.confirm(
        "¿Olvidar todo lo explorado en este mapa? Cada jugador conservará solo lo que ve ahora. También se borrarán las zonas que revelaste a mano. No se puede deshacer.",
        { confirmLabel: "Olvidar todo", danger: true },
      );
      if (!ok || open !== current || playerPreview) return;
      await open.scene.forgetAllExplored();
      if (open === current) setMessage("Se borró la memoria del mapa.");
    } catch {
      if (open === current) setMessage("No se pudo borrar la memoria del mapa. Volvé a intentar.", true);
    } finally {
      open.forgetting = false;
    }
  }

  function menuAction(id) {
    if (playerPreview || current?.scene?.role !== "narrator") {
      if (id === "fit" || id === "center") current?.spatial?.reset();
      if (id === "fit") current?.view.fit();
      if (id === "center" && !current?.centerCharacter?.(playerPreview ? el("map-preview-player").value : undefined)) {
        setMessage("El personaje no está visible en este mapa.");
      }
      return;
    }
    if (id === "help") return openPanel("help");
    if (id === "layers") return setLayers(MAP_LAYERS, !MAP_LAYERS.some(layerShown));
    if (id.startsWith("draw.")) pickDraw(id);
    else if (id === "move.select") choose({ tool: "move", moveMode: "move" });
    else if (id === "move.laser") choose({ tool: "move", moveMode: "laser" });
    else if (id === "move.selectAll") {
      choose({ tool: "move", moveMode: "move" });
      current?.view.selectAllTokens();
    }
    else if (id.startsWith("measure.color.")) {
      const colour = id.slice("measure.color.".length);
      current?.view.setMeasureTool({ color: colour === "default" ? null : colour });
      toolbar?.refresh();
    } else if (id === "measure.clear") current?.view.clearMeasures();
    else if (id === "fog.coverAll") current?.view.coverAllFog();
    else if (id === "fog.deleteAll") current?.view.clearFog();
    else if (id === "fog.hideRooms") hideRooms();
    else if (id === "lighting.revealAll") current?.view.revealAllExplored();
    else if (id === "lighting.forgetAll") void forgetAll();
    else if (id === "lighting.settings") current?.view.openLightingSettings();
    else if (id === "undo") current?.view.undo();
    else if (id === "redo") current?.view.redo();
  }

  function actionEnabled(id) {
    const history = current?.view.history;
    if (id === "undo") return !!history?.undo;
    if (id === "redo") return !!history?.redo;
    if (id === "fog.deleteAll") return !!current?.view.hasFog;
    if (id === "measure.clear") return !!current?.view.hasKeptMeasures;
    // Solo el pincel tiene tamaño, y solo una textura el suyo.
    if (id === "fog.brushSize") return picked.fogShape === "brush";
    // Como en Atlas, las filas quedan en su lugar, apagadas, cuando no dicen nada: sin pincel, o con una puerta.
    if (id === "rooms.brushSize" || id === "rooms.stabilize") return ["brush", "bucket"].includes(picked.roomShape) && picked.roomAction !== "door";
    if (id === "rooms.bucketRadius" || id === "rooms.bucketSensitivity") return picked.roomShape === "bucket" && picked.roomAction !== "door";
    if (id === "fog.tileSize") return fogLook().kind === "picture";
    if (id === "fog.hideRooms") return !!current?.view.hasRoomWalls;
    if (id === "lighting.revealAll" || id === "lighting.forgetAll") return !!lighting()?.enabled;
    // Como en Atlas, sin clima sus deslizadores quedan en su lugar, apagados.
    if (WEATHER_ROWS.includes(id)) return !!current?.view.store.getState().weather;
    return true;
  }

  function showBars(on) {
    el("map-scene-toolbar").classList.toggle("hidden", !on);
    if (on) toolbar?.refresh();
  }

  function closeSceneMenu() {
    el("map-scene-scene-menu")?.classList.add("hidden");
    el("map-scene-scene-button")?.setAttribute("aria-expanded", "false");
    el("map-scene-scene-holder")?.setAttribute("data-state", "closed");
  }

  function bindGridOpacity(open) {
    const levels = [0, 33, 67, 100];
    const saved = () => Math.round(open.view.store.getState().grid.alpha * 100);
    const holder = el("map-scene-grid-opacity");
    const shown = el("map-scene-grid-percent");
    let value = saved();
    let dragging = false;
    let saving = false;

    function draw(percent) {
      value = percent;
      shown.textContent = percent + "%";
      slider.update({ values: [levels.indexOf(percent)], min: 0, max: levels.length - 1, step: 1, labels: ["Visibilidad de la grilla"] });
      slider.node.querySelector('[role="slider"]').setAttribute("aria-valuetext", shown.textContent);
    }

    // Una escritura al soltar. Si se usan las flechas rápido, guardar el último valor en orden.
    async function commit() {
      dragging = false;
      if (saving || current !== open || value === saved()) return;
      saving = true;
      try {
        let sent;
        do {
          sent = value;
          await open.scene.updateScene({ gridOpacity: sent });
        } while (current === open && !dragging && sent !== value);
      } catch (error) {
        if (current !== open) return;
        console.error("map-scene: no se pudo guardar la visibilidad de la grilla", error);
        if (!dragging) {
          draw(saved());
          open.view.previewGridOpacity(value);
        }
        setMessage("No se pudo guardar la visibilidad de la grilla.", true);
      } finally {
        saving = false;
      }
    }

    const slider = ns.atlasControls.slider({
      onPress: () => { dragging = true; },
      onChange: (_, index) => {
        if (current !== open) return;
        draw(levels[index]);
        open.view.previewGridOpacity(value);
      },
      onCommit: commit,
    });
    holder.replaceChildren(slider.node);
    draw(value);
    open.syncGridOpacity = () => {
      if (!dragging && !saving) draw(saved());
      else if (value !== saved()) open.view.previewGridOpacity(value);
    };
  }

  function showGrid() {
    const { grid } = current.view.store.getState();
    const spatial = !!current.hasVolume;
    for (const node of el("map-scene-scene-menu").querySelectorAll("[data-grid-flat]")) {
      node.classList.toggle("hidden", spatial);
    }
    el("map-scene-grid-size-label").textContent = spatial ? "Tamaño de casilla (%)" : "Casilla (px)";
    const field = el("map-scene-grid-size");
    field.step = spatial ? "5" : "any";
    const hint = el("map-scene-grid-scale-hint");
    hint.classList.toggle("hidden", !spatial);
    if (spatial) {
      const span = (grid.size / 100).toLocaleString("es-AR");
      hint.textContent = `1 m de juego = ${span} m en Blender`;
      field.setAttribute("aria-describedby", hint.id);
    } else field.removeAttribute("aria-describedby");
    el("map-scene-grid-meters").value = String(grid.metersPerCell ?? 1).replace(".", ",");
    el("map-scene-grid-size").value = String(grid.size);
    el("map-scene-grid-offset-x").value = String(grid.offsetX);
    el("map-scene-grid-offset-y").value = String(grid.offsetY);
  }

  function readMeters(field) {
    const raw = field.value.trim().replace(",", ".");
    const meters = Number(raw);
    return /^(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(raw) && Number.isFinite(meters) && meters > 0 ? meters : null;
  }

  async function changeGrid() {
    const open = current;
    if (open?.scene?.role !== "narrator") return;
    const metersPerCell = open.hasVolume ? 1 : readMeters(el("map-scene-grid-meters"));
    if (metersPerCell === null) {
      showGrid();
      setMessage("Ingresá una distancia mayor que cero en metros.", true);
      return;
    }
    const size = Number(el("map-scene-grid-size").value);
    const stored = open.view.store.getState().grid;
    const offsetX = open.hasVolume ? stored.offsetX : Number(el("map-scene-grid-offset-x").value);
    const offsetY = open.hasVolume ? stored.offsetY : Number(el("map-scene-grid-offset-y").value);
    if (!(size >= 10 && size <= 500) || !Number.isFinite(offsetX) || !Number.isFinite(offsetY)) {
      showGrid();
      return;
    }
    try {
      const grid = { ...stored, size, metersPerCell, offsetX, offsetY };
      await open.scene.updateScene({ grid });
      if (open === current) setMessage("Grilla guardada.");
    } catch (error) {
      if (open !== current) return;
      console.error("map-scene: no se pudo guardar la grilla", error);
      showGrid();
      setMessage("No se pudo guardar la grilla.", true);
    }
  }

  function showAlignment(state, error = "") {
    alignmentState = state;
    for (const way of ["find", "measure", "reference"]) {
      const button = el("map-scene-align-" + way);
      button.disabled = state.busy || savingAlignment;
      button.classList.toggle("active", state.way === way);
      button.setAttribute("aria-pressed", String(state.way === way));
    }
    const distance = el("map-scene-reference-meters");
    const invalid = state.way === "reference" && readMeters(distance) === null;
    const panel = el("map-scene-align");
    if (savingAlignment || state.busy) panel.dataset.phase = "busy";
    else if (error || invalid || state.invalid) panel.dataset.phase = "error";
    else if (state.canApply) panel.dataset.phase = "preview";
    else panel.dataset.phase = state.way ? "mark" : "intro";
    distance.disabled = savingAlignment;
    el("map-scene-align-cancel").disabled = savingAlignment;
    distance.setAttribute("aria-invalid", String(invalid));
    el("map-scene-reference").hidden = state.way !== "reference";
    el("map-scene-align-apply").disabled = savingAlignment || !state.canApply;
    el("map-scene-hint").textContent = savingAlignment ? "Guardando la grilla…" : error || state.hint;
  }

  function openAlignment() {
    if (!current?.scene || current.scene.role !== "narrator" || alignment) return;
    if (!current.view.hasBackground) {
      setMessage("Primero subí una imagen de fondo: la grilla se alinea sobre ella.");
      return;
    }
    closeSceneMenu();
    choose({ tool: "move" });
    showBars(false);
    setMessage("");
    el("map-scene-align").classList.remove("hidden");
    el("map-scene-reference-meters").value = "1";
    current.flatCamera?.();
    alignment = current.view.startGridAlignment(showAlignment);
  }

  function closeAlignment() {
    if (!alignment) return false;
    alignment = null;
    savingAlignment = false;
    alignmentState = null;
    current?.view.endGridAlignment();
    el("map-scene-align")?.classList.add("hidden");
    if (current?.scene?.role === "narrator") {
      showBars(true);
      applyTool();
    }
    return true;
  }

  async function applyAlignment() {
    const result = alignment?.result;
    if (savingAlignment || !result || !current?.scene) return;
    const session = alignment;
    const grid = current.view.store.getState().grid;
    savingAlignment = true;
    showAlignment(alignmentState);
    try {
      await current.scene.updateScene({
        grid: { ...grid, type: result.gridType || grid.type, size: result.cellSize, offsetX: result.offsetX, offsetY: result.offsetY },
      });
      if (session !== alignment) return;
      closeAlignment();
      setMessage("Grilla alineada.");
    } catch (error) {
      if (session !== alignment) return;
      console.error("map-scene: no se pudo guardar la grilla", error);
      savingAlignment = false;
      showAlignment(alignmentState, "No se pudo guardar la grilla. Volvé a intentarlo.");
    }
  }

  function uploadKey(prefix, filename) {
    const clean = String(filename || "fondo").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    return `${prefix}/${Date.now()}-${clean}`;
  }

  // Mismo lugar y misma cuenta de espacio que los fondos del mapa anterior.
  async function uploadBackground(chronicleId, file) {
    if (!current?.scene || !file) return;
    const open = current;
    const url = await uploadImage(chronicleId, file, "map-scene");
    if (!url) return;
    try {
      await open.scene.updateScene({ backgroundUrl: url });
      setMessage("Imagen de fondo guardada.");
    } catch (error) {
      console.error("map-scene: no se pudo guardar el fondo", error);
      setMessage("No se pudo subir la imagen de fondo.", true);
    }
  }

  /** Sube una imagen de la escena (su fondo, la de su niebla) y devuelve su dirección; null si no se pudo, ya avisado. */
  async function uploadImage(chronicleId, file, kind) {
    if (!current?.scene || !file) return null;
    const open = current;
    setMessage("Subiendo imagen…");
    try {
      const quota = await global.supabase.rpc("check_user_storage_quota", { p_incoming_bytes: file.size });
      if (quota.error || quota.data?.error) throw quota.error || new Error(quota.data.error);
      if (quota.data && quota.data.allowed === false) {
        setMessage("");
        const showLimit = global.ABNShared?.modal?.showChronicleStorageLimitReached;
        if (typeof showLimit === "function") await showLimit();
        else setMessage("No queda espacio para subir la imagen.", true);
        return null;
      }
      const bucket = global.supabase.storage.from("encounter-backgrounds");
      const path = uploadKey(`chronicle/${chronicleId}/encounter-backgrounds/${kind}-${open.scene.scene.id}`, file.name);
      const upload = await bucket.upload(path, file, { upsert: false });
      if (upload.error) throw upload.error;
      return bucket.getPublicUrl(path).data.publicUrl;
    } catch (error) {
      console.error("map-scene: no se pudo subir la imagen", error);
      setMessage("No se pudo subir la imagen.", true);
      return null;
    }
  }

  function changeLighting(changes) {
    if (!current) return;
    const state = current.view.store.getState();
    state.setLighting({ ...state.lighting, ...changes });
  }

  /**
   * Cambia el clima de la escena, como `SceneWeatherSection` de Atlas: elegir un tipo lo pone con
   * el viento y la densidad que tenía (o los de uno nuevo); `null` lo saca. Sin clima, el viento no cambia nada.
   */
  function changeWeather(changes) {
    if (!current) return;
    const state = current.view.store.getState();
    if (changes === null) state.setWeather(null);
    else if (changes.kind) state.setWeather({ ...global.ABNMapEngine.WEATHER_START, ...state.weather, ...changes });
    else if (state.weather) state.setWeather({ ...state.weather, ...changes });
  }

  function onKey(event) {
    if (current?.freeCamera) return;
    if (!current || current.forgetting || !el("map-scene-toolbar") || el("map-library")?.open) return;
    // Con el diálogo de un token abierto, las teclas son suyas aunque el foco haya quedado afuera.
    if (ns.tokenDialog.isOpen() || ns.lightingSettings.isOpen() || ns.pinNote.isOpen()) return;
    if (playerPreview) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== "escape" && event.target.tagName === "SELECT") return;
      if (key === "d" || (key === "escape" && picked.tool === "move")) {
        event.preventDefault();
        setPlayerPreview(false);
      } else toolKey(key);
      return;
    }
    if (event.target.closest?.("input:not([type=checkbox]):not([type=range]), select, textarea")) return;
    const key = event.key.toLowerCase();
    if (el("mesa-panel")?.matches(":popover-open") && key === "escape") return;
    if (current.scene?.role === "narrator" && !alignment && !event.metaKey && !event.ctrlKey
      && !event.altKey && !event.repeat && (key === "a" || key === "?")) {
      event.preventDefault();
      openPanel(key === "a" ? "assets" : "help");
      return;
    }
    if (event.metaKey || event.ctrlKey) {
      if (alignment || current.scene?.role !== "narrator") return;
      // Seleccionar todo, como en Atlas: los tokens que se ven.
      if (key === "a" && !event.shiftKey) {
        event.preventDefault();
        if (picked.tool !== "move") choose({ tool: "move" });
        current.view.selectAllTokens();
        return;
      }
      // Copiar, cortar, pegar y duplicar tokens y luces, con las teclas de Atlas (keyboard/mapHotkeys.ts).
      if (!event.shiftKey && !event.altKey && "cxvd".includes(key) && key.length === 1) {
        // Copiar y cortar son del texto elegido en la página, si lo hay.
        const pageText = (key === "c" || key === "x") && !!global.getSelection?.()?.toString();
        if (pageText || playerPreview || !["move", "wall", "light"].includes(engineTool())) return;
        if (key === "v") current.view.pasteClipboard();
        else if (key === "c" ? !current.view.copySelection() : key === "x" ? !current.view.cutSelection() : !current.view.duplicateSelection()) return;
        event.preventDefault();
        return;
      }
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) current.view.redo();
      else current.view.undo();
      return;
    }
    if (key === "escape" && closeContextMenu()) return;
    if (alignment) {
      if (key === "escape" && !savingAlignment) closeAlignment();
      return;
    }
    // Escape primero deja lo que se estaba trazando; sin nada a medio hacer, vuelve a mover.
    if (key === "escape" && current.view.cancelTool()) return;
    // Después suelta lo elegido con la herramienta Mover.
    if (key === "escape" && (picked.tool === "move" || picked.tool === "draw") && current.view.clearSelection()) return;
    if (key === "enter" && current.view.confirmTool()) return;
    if ((key === "delete" || key === "backspace") && current.scene?.role === "narrator" && current.view.deleteSelection()) {
      event.preventDefault();
      return;
    }
    if (event.altKey || event.shiftKey || event.repeat) return;
    toolKey(key);
  }

  /** Las teclas de la barra, las de Atlas (keyboard/mapHotkeys.ts, toolbar/useToolbarHotkeys.ts). */
  function toolKey(key) {
    if (playerPreview || current?.scene?.role !== "narrator") {
      if (key === "m") choose({ tool: picked.tool === "measure" ? "move" : "measure" });
      else if (key === "v" || key === "escape") choose({ tool: "move" });
      return;
    }
    const toolSpec = (id) => ns.toolbarCatalog.tools.find((tool) => tool.id === id);
    if (key === "escape") choose({ tool: "move", moveMode: "move" });
    // Otra vez la tecla de mover pasa de la mano al láser y de vuelta (`MOVE_TOOLS` de Atlas).
    else if (key === "v") choose({ tool: "move", moveMode: picked.tool === "move" && picked.moveMode !== "laser" ? "laser" : "move" });
    // Otra vez la tecla de la niebla pasa de añadir a borrar; la de medir, al modo siguiente.
    else if (key === "f") choose(picked.tool === "fog" ? { fogMode: picked.fogMode === "fog" ? "eraser" : "fog" } : { tool: "fog" });
    else if (key === "m") {
      if (picked.tool !== "measure") return choose({ tool: "measure" });
      const modes = toolSpec("measure").modes.choices.filter((choice) => choice.ready);
      const at = modes.findIndex((choice) => choice.value === picked.measureMode);
      choose({ measureMode: modes[(at + 1) % modes.length].value });
    } else if (key === "k") {
      // Con la regla, K prende y apaga Conservar (`measureKeep` de Atlas).
      if (picked.tool === "measure") changeMeasure("measure.keep", !current?.view.measureTool.keep);
    } else if (key === "b") {
      // Otra vez la tecla del lápiz pasa al modo siguiente (`nextDrawMode` de Atlas).
      if (picked.tool !== "draw") return choose({ tool: "draw" });
      const modes = toolSpec("draw").modes.choices.filter((choice) => choice.ready);
      const at = modes.findIndex((choice) => choice.value === picked.drawMode);
      choose({ drawMode: modes[(at + 1) % modes.length].value });
    } else if (key === "w") choose({ tool: "lighting" });
    else if (key === "p") choose({ tool: "pin" });
    else if (key === "l") menuAction("layers");
    // La vista del narrador o la de los jugadores.
    else if (key === "d" && current?.scene?.role === "narrator") {
      setPlayerPreview(!playerPreview);
    }
  }

  function sceneIdFromHash() {
    const query = global.location.hash.split("?")[1] || "";
    return new URLSearchParams(query).get("id");
  }

  function setPlayerPreview(value) {
    if (!current?.playerPreview || playerPreview === value) return;
    current.playerPreview.set(value);
    playerPreview = value;
    closeSceneMenu();
    closeContextMenu();
    choose({ tool: "move", moveMode: "move" });
    if (value) {
      current.view.clearSelection();
      ns.lightPanel.show(null);
    }
    bindToolbar(value);
    showBars(true);
    current.closeDoorCard?.();
    current.doorPrompts?.forEach(({ mark }) => { mark.hidden = value; });
    current.turnsPreview?.(value);
    current.view.refreshPermissions();
  }

  // La marca cubre el control de la puerta. Consultar un pedido nunca cambia el muro.
  function showDoorPrompt(open, doorId, prompt) {
    if (current !== open) return;
    const prompts = open.doorPrompts ??= new Map();
    prompts.get(doorId)?.remove();
    if (!prompt) return;
    const { element } = ns.atlasControls;
    const canvas = el("map-scene-canvas");
    const name = prompt.name || "Un personaje";
    const mark = element("button", "map-door-mark");
    mark.type = "button";
    mark.hidden = playerPreview;
    mark.setAttribute("aria-expanded", "false");
    const label = prompt.count > 1 ? prompt.count + " pedidos de apertura" : name + " quiere abrir esta puerta";
    mark.setAttribute("aria-label", label);
    mark.title = label;
    mark.append(element("span", "map-door-badge", prompt.count > 1 ? String(prompt.count) : "!"));

    const card = element("section", "map-door-ask");
    card.hidden = true;
    card.setAttribute("aria-label", "Pedido de apertura");
    const description = element("p");
    description.append(element("strong", "", name), " quiere abrir esta puerta.");
    const actions = element("div", "map-door-actions");
    const button = (text, variant, accept) => {
      const node = element("button", "btn " + variant, text);
      node.type = "button";
      node.addEventListener("click", () => prompt.answer(accept));
      actions.append(node);
    };
    button("Rechazar", "btn--ghost", false);
    button(prompt.locked ? "Destrabar y abrir" : "Abrir", "btn--primary", true);
    card.append(description, actions);
    canvas.append(mark, card);

    let x, y, radius, offscreen;
    function position() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const r = Math.max(15, radius + 4);
      offscreen = x < 0 || y < 0 || x > w || y > h;
      const size = offscreen ? 15 : r;
      const cx = offscreen ? Math.max(24, Math.min(w - 24, x)) : x;
      const cy = offscreen ? Math.max(26, Math.min(h - 86, y)) : y;
      mark.classList.toggle("is-offscreen", offscreen);
      mark.classList.toggle("is-near-top", !offscreen && y < r + 20);
      mark.classList.toggle("is-near-right", !offscreen && x > w - r - 20);
      mark.title = offscreen ? "Ver puerta · " + label : label;
      mark.style.width = mark.style.height = 2 * size + "px";
      mark.style.left = cx + "px";
      mark.style.top = cy + "px";
      if (card.hidden) return;
      const above = cy - size - 24 - card.offsetHeight;
      const top = above >= 8 ? above : cy + size + 24;
      card.style.top = Math.max(8, Math.min(h - card.offsetHeight - 8, top)) + "px";
      card.style.left = Math.max(8, Math.min(w - card.offsetWidth - 8, cx - card.offsetWidth / 2)) + "px";
    }
    function outside(event) {
      if (!mark.contains(event.target) && !card.contains(event.target)) close();
    }
    function escape(event) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
      mark.focus({ preventScroll: true });
    }
    function close() {
      if (card.hidden) return;
      card.hidden = true;
      mark.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
      open.closeDoorCard = null;
    }
    mark.addEventListener("click", () => {
      if (offscreen) open.view.centerDoor(doorId);
      else if (!card.hidden) return close();
      open.closeDoorCard?.();
      open.closeDoorCard = close;
      card.hidden = false;
      mark.setAttribute("aria-expanded", "true");
      position();
      document.addEventListener("pointerdown", outside, true);
      document.addEventListener("keydown", escape, true);
    });
    const stop = open.view.followDoor(doorId, (px, py, pr) => {
      x = px;
      y = py;
      radius = pr;
      position();
    });
    const resize = new ResizeObserver(position);
    resize.observe(canvas);
    resize.observe(card);
    prompts.set(doorId, { mark, remove() {
      close();
      stop();
      resize.disconnect();
      card.remove();
      mark.remove();
      prompts.delete(doorId);
    } });
  }

  // La cámara es local a esta pantalla. Cambiarla conserva la partida y el turno. Las herramientas de plano se usan en Cenital.
  function bindCamera(opening, container) {
    const source = opening.scene.scene.volume;
    if (source?.format !== "babn.room/1" || !/^[a-z0-9_-]+\/[a-f0-9]{64}\.json$/.test(source.manifest)) return;

    opening.hasVolume = true;
    // El escenario 3D empieza con colocación libre. Mover → Ajustar rige las dos cámaras.
    opening.view.setSelectSnap(false);
    let layer, stopped = false;
    function firstPerson(free) {
      container.classList.toggle("is-free-camera", free);
      opening.freeCamera = free;
      if (current !== opening || stopped) return;
      if (free) {
        closeContextMenu();
        opening.view.setTool("move");
      }
      else applyTool();
    }
    const canvas = document.createElement("canvas");
    canvas.className = "mesa-volume";
    const notice = document.createElement("div");
    notice.className = "mesa-volume-loading";
    notice.setAttribute("role", "status");
    notice.textContent = "Cargando la sala 3D…";
    container.append(notice);
    function failure(error) {
      if (stopped) return;
      console.error("Vista 3D", error);
      layer?.destroy();
      opening.spatial = layer = null;
      notice.textContent = "No se pudo cargar la sala 3D. Recargá la página para reintentar.";
      container.append(notice);
    }
    opening.flatCamera = () => layer?.reset();
    opening.closeCamera = () => {
      stopped = true;
      opening.spatial = null;
      layer?.destroy();
      notice.remove();
      container.classList.remove("is-free-camera");
    };
    async function start() {
      const module = await import(new URL("map-engine/dist/abn-volume.js", document.baseURI).href);
      if (stopped) return;
      const url = global.ABN_SUPABASE_URL + "/storage/v1/object/public/encounter-assets/" + source.manifest;
      const ownCharacter = token => !!token.characterSheetId &&
        (playerPreview ? token.characterSheetId === el("map-preview-player").value : opening.scene.ownsSheet(token.characterSheetId));
      const mounted = await module.mount(canvas, opening.view, failure, source, url, firstPerson, ownCharacter);
      if (stopped) { mounted.destroy(); return; }
      opening.spatial = layer = mounted;
      container.insertBefore(canvas, container.querySelector("canvas"));
      layer.show();
      notice.remove();
    }
    start().catch(failure);
  }

  async function closeCurrent() {
    closeAlignment();
    closeContextMenu();
    ns.lightPanel.show(null);
    ns.tokenDialog.show(null);
    ns.lightingSettings.show(null);
    ns.pinNote.show(null);
    const open = current;
    current = null;
    if (!open) return;
    open.closeCamera?.();
    open.closeLibrary?.();
    open.doorPrompts?.forEach((prompt) => prompt.remove());
    open.stopWatching?.();
    open.playerPreview?.stop();
    playerPreview = false;
    open.stopEncounter?.();
    el("mesa-panel")?.hidePopover?.();
    try {
      await open.scene?.close();
    } finally {
      open.view.destroy();
    }
  }

  /** Borra de la escena los tokens elegidos (Supr con la herramienta Mover), para todos. */
  async function removeTokens(opening, ids) {
    if (!opening.scene || opening.scene.role !== "narrator") return;
    const results = await Promise.allSettled(ids.map((id) => opening.scene.removeToken(id)));
    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length > 0) {
      console.error("map-scene: no se pudieron borrar tokens", failed.map((result) => result.reason));
      setMessage(failed.length === 1 ? "No se pudo borrar un token." : `No se pudieron borrar ${failed.length} tokens.`, true);
    }
  }

  async function openSceneById(sceneRow, mine) {
    const sceneId = sceneRow.id;
    const engine = global.ABNMapEngine;
    const canvas = el("map-scene-canvas");
    el("map-scene-empty").classList.add("hidden");
    canvas.classList.remove("hidden");

    const opening = { view: null, scene: null, canPing: () => !alignment && !playerPreview };
    opening.view = await engine.MapView.create({
      container: canvas,
      // En «Ver como» solo se mira, salvo mientras se arma el encuentro: ahí el narrador mueve las fichas
      // del jugador elegido para probar paredes y luces, con los mismos topes de pared que ese jugador.
      canMove: token => playerPreview
        ? !inGame() && !!opening.scene && !!opening.playerPreview?.controls(token)
        : !!opening.scene && opening.scene.canMove(token) && (opening.exploration?.canMove(token) ?? true),
      canAskDoor: token => playerPreview ? !!opening.playerPreview?.controls(token)
        : !!opening.scene?.controlsToken(token) && (opening.exploration?.canAct(token.id) ?? true),
      limitDrag: (id, point) => opening.exploration?.limit(id, point),
      controlsToken: token => playerPreview ? !!opening.playerPreview?.controls(token) : !!opening.scene?.controlsToken(token),
      onDoorRequest: (doorId, tokenId) => {
        if (!playerPreview && opening.exploration?.canAct(tokenId) !== false) opening.scene?.requestDoor(doorId, tokenId);
      },
      onTokenDrag: (id, x, y) => {
        opening.movement?.drag(id, x, y);
        opening.scene?.sendDrag(id, x, y);
      },
      onPlayerPick: id => { opening.exploration?.pick(id); opening.movement?.pick(id); },
      onTokenDragCancel: (id) => opening.movement?.cancel(id),
      turnRuler: (id) => opening.movement?.ruler(id),
      onLaser: (state) => opening.scene?.sendLaser(state),
      fogPictureUrl,
      onTokenDrop: (id, x, y) => {
        if (opening.exploration?.drop(id, x, y)) return;
        if (!opening.movement?.drop(id, x, y)) opening.scene?.dropToken(id, x, y);
      },
      playerView: () => opening.scene?.role !== "narrator" || playerPreview,
      layerShown,
      canEdit: () => !playerPreview && opening.scene?.role === "narrator",
      onNotice: (text) => setMessage(text),
      onMenu: openContextMenu,
      tokenActions: (id) => opening.tokenActions?.(id) || [],
      pinActions: id => opening.discovery?.menu("pin", id) || [],
      onSight: visible => opening.discovery?.checkSight(visible),
      onLightPanel: (panel) => ns.lightPanel.show(panel),
      onTokensRemove: (ids) => removeTokens(opening, ids),
      onTokensChange: (ids, changes) => {
        if (opening.scene?.role === "narrator") void opening.scene.updateTokens(ids, changes);
      },
      onTokensAdd: async (tokens) => {
        if (opening.scene?.role !== "narrator") return [];
        const copies = ns.numberCopies(tokens, opening.view.store.getState().tokens);
        return (await opening.scene.addTokens(copies)).map((token) => token.id);
      },
      onTokenDialog: (dialog) => ns.tokenDialog.show(dialog, opening.scene?.scene.volume, opening.spatial?.preview),
      onForgetExplored: forgetAll,
      onLightingSettings: (settings) => ns.lightingSettings.show(settings),
      // Los enlaces de la nota se buscan en la crónica de la escena.
      onPinNote: (note) => ns.pinNote.show(note, opening.scene?.scene?.chronicleId ?? localStorage.getItem("currentChronicleId"), opening.takes),
    });
    try {
      opening.scene = await engine.openScene({
        client: global.supabase,
        localApi: typeof ABN_LOCAL_SUPABASE !== "undefined" ? ABN_LOCAL_SUPABASE?.url ?? null : null,
        sceneId,
        view: opening.view,
        onError: (message, error) => {
          console.warn("map-scene:", message, error);
          setMessage(message, true);
        },
        onDoorPrompt: (doorId, prompt) => showDoorPrompt(opening, doorId, prompt),
        onPlayerMemory: () => opening.playerPreview?.refresh(),
        onPing: ping => opening.pings?.show(ping),
        onTokenSaved: (id) => opening.movement?.saved(id),
        onDoorNotice: (message) => { if (current === opening) setMessage(message); },
        onSceneChange: (scene) => {
          if (current !== opening) return;
          el("map-scene-status").value = scene.status;
          layersChanged();
          opening.view.refreshPermissions();
          opening.updateTurns?.();
          el("map-scene-title").textContent = scene.name;
        },
        onClosed: () => {
          if (mine !== generation || current !== opening) return;
          void closeCurrent();
          showEmpty("La escena ya no está en juego.");
        },
      });
    } catch (error) {
      opening.view.destroy();
      if (mine !== generation) return;
      if (error instanceof engine.SceneUnavailableError) showEmpty("Esta escena no está disponible.");
      else {
        console.error("map-scene: no se pudo abrir la escena", error);
        showEmpty("No se pudo abrir la escena.");
      }
      return;
    }
    if (mine !== generation) {
      await opening.scene.close();
      opening.view.destroy();
      return;
    }
    current = opening;
    bindCamera(opening, canvas);
    opening.encounterId = sceneRow.encounter_id;
    if (opening.scene.role === "narrator") {
      opening.playerPreview = ns.bindPlayerPreview(opening, () => setPlayerPreview(false), setMessage);
    }
    opening.stopEncounter = ns.bindEncounter(opening, setMessage);
    if (opening.encounterId && opening.scene.role === "player") {
      opening.stopWatching = global.ABNShared.mapEncounters.watch(opening.scene.scene.chronicleId, async () => {
        const { data, error } = await global.supabase.rpc("map_scene_role", { p_scene_id: sceneId });
        if (error || data || current !== opening || mine !== generation) return;
        void closeCurrent();
        setMessage("");
        showEmpty("El encuentro ya no está en juego.");
      });
    }
    opening.view.setLaserLook(savedLaser());
    opening.view.setGmFogOpacity(savedFogOpacity());
    opening.view.setShowsDragDistance(localStorage.getItem(DRAG_DISTANCE_KEY) !== "never");
    lastFogPicture = opening.view.fogLook.kind === "picture" ? opening.view.fogLook : null;
    opening.view.refreshPermissions();

    const status = el("map-scene-status");
    status.setAttribute("aria-label", opening.encounterId ? "Estado del encuentro" : "Estado de la escena");
    status.value = opening.scene.scene.status;
    // Recién ahora se sabe si se arma o se juega: el motor vuelve a leer qué capas van.
    opening.view.refreshLayers();
    toolbar?.refresh();
    status.classList.toggle("hidden", opening.scene.role !== "narrator");
    playerPreview = false;
    resetTools();
    bindToolbar(opening.scene.role !== "narrator");
    showBars(true);
    if (opening.scene.role === "narrator") bindGridOpacity(opening);
    showGrid();
    // Otro narrador puede cambiar la iluminación o la grilla desde su pantalla.
    opening.view.store.subscribe((state, previous) => {
      if (current !== opening) return;
      // Prender o apagar la iluminación cambia si las zonas exploradas se pueden editar.
      if (state.lighting.enabled !== previous.lighting.enabled) applyTool();
      else if (state.lighting !== previous.lighting || state.weather !== previous.weather) toolbar?.refresh();
      // "Eliminar toda la niebla" solo tiene qué hacer si hay niebla.
      if ((Object.keys(state.fog).length > 0) !== (Object.keys(previous.fog).length > 0)) toolbar?.refresh();
      // "Borrar" de la regla solo tiene qué hacer si hay algo conservado.
      if (state.measures !== previous.measures && picked.tool === "measure") toolbar?.refresh();
      if (state.grid !== previous.grid) {
        opening.syncGridOpacity?.();
        const { type, metersPerCell, size, offsetX, offsetY } = state.grid;
        const prior = previous.grid;
        if (type !== prior.type || metersPerCell !== prior.metersPerCell || size !== prior.size
          || offsetX !== prior.offsetX || offsetY !== prior.offsetY) showGrid();
      }
    });
    opening.view.onHistoryChange(() => {
      if (current === opening) toolbar?.refresh();
    });
    opening.view.onSelectionChange(() => {
      if (current === opening) toolbar?.refresh();
    });
    // La barra del lápiz muestra el estilo de lo dibujado que está elegido, o el del lápiz.
    opening.view.onDrawToolChange(() => {
      if (current === opening && picked.tool === "draw") toolbar?.refresh();
    });

  }

  function openPanel(name) {
    const panel = el("mesa-panel");
    if (name === "assets") {
      if (current?.scene?.role !== "narrator" || playerPreview || alignment) return;
      panel.hidePopover();
      closeContextMenu();
      current.closeDoorCard?.();
      ns.openLibrary(current, setMessage);
      return;
    }
    if (panel.matches(":popover-open")) return panel.hidePopover();
    el("mesa-panel-title").textContent = "Ayuda de la herramienta";
    const body = el("mesa-panel-body");
    body.replaceChildren();
    panel.showPopover();
    const text = document.createElement("p");
    text.textContent = toolHint;
    body.append(text);
    for (const [key, label] of [
      ["V", "Mover o señalar"],
      ["F", "Niebla"],
      ["B", "Lápiz"],
      ["M", "Regla"],
      ["P", "POI · Punto de interés"],
      ["A", "Recursos"],
    ]) {
      const row = document.createElement("div");
      const k = document.createElement("kbd");
      k.textContent = key;
      row.textContent = label;
      row.append(k);
      body.append(row);
    }
  }

  function bindToolbar(player) {
    el("map-scene-dock").classList.toggle("player-dock", player);
    el("map-scene-end").parentElement.classList.toggle("hidden", player);
    toolbar?.destroy();
    toolbar = ns.createToolbar({
      player,
      main: el("map-scene-tools"),
      side: el("map-scene-side"),
      end: el("map-scene-end"),
      sub: el("map-scene-subbar"),
      state: picked,
      choose: (key, value) => value === "assets" ? openPanel("assets") : choose({ [key]: value }),
      act: menuAction,
      enabled: actionEnabled,
      value: menuValue,
      change: changeMenu,
      menu: barMenu,
      picture: (id, value) => (id === "fog.texture" ? fogTextureUrl(value) : ""),
      hint: menuHint,
      format: menuFormat,
      narratorView: () => !playerPreview,
      setNarratorView: (on) => {
        if (!current) return;
        setPlayerPreview(!on);
      },
    });
  }

  function bindControls(chronicleId) {
    const back = el("mesa-back");
    back.href = "#chronicle?id=" + encodeURIComponent(chronicleId);
    back.onclick = (event) => {
      sessionStorage.setItem("chronicle-tab", current?.scene?.role === "narrator" ? "mesa" : "resumen");
      if (global.__abnEmbedMode) {
        event.preventDefault();
        global.parent.postMessage({ type: "abn-encounter-embed-close" }, global.location.origin);
      }
    };
    el("map-scene-status").addEventListener("change", async (event) => {
      if (!current?.scene) return;
      const open = current;
      const select = event.target;
      select.disabled = true;
      try {
        if (open.encounterId) {
          const { error } = await global.ABNShared.mapEncounters.setStatus(open.encounterId, select.value);
          if (error) throw error;
        } else {
          await open.scene.updateScene({ status: select.value });
        }
        if (current === open) {
          setMessage("Estado guardado.");
          layersChanged();
          open.view.refreshPermissions();
        }
      } catch (error) {
        if (current !== open) return;
        console.error("map-scene: no se pudo cambiar el estado", error);
        select.value = open.scene.scene.status;
        setMessage(global.ABNShared.mapEncounters.statusError(error), true);
      } finally {
        select.disabled = false;
      }
    });
    el("map-scene-scene-button").addEventListener("click", (event) => {
      const open = el("map-scene-scene-menu").classList.toggle("hidden") === false;
      event.currentTarget.setAttribute("aria-expanded", String(open));
      el("map-scene-scene-holder").dataset.state = open ? "open" : "closed";
    });
    ns.atlasControls.tooltip(el("map-scene-scene-button").parentElement, () => ({ label: "Mapa y grilla" }));
    el("map-scene-align-button").addEventListener("click", openAlignment);
    el("map-scene-align-find").addEventListener("click", () => alignment?.find());
    el("map-scene-align-measure").addEventListener("click", () => alignment?.measure());
    const distance = el("map-scene-reference-meters");
    el("map-scene-align-reference").addEventListener("click", () => alignment?.traceReference(readMeters(distance) ?? 0));
    distance.addEventListener("input", () => alignment?.setReferenceMeters(readMeters(distance) ?? 0));
    distance.addEventListener("keydown", (event) => {
      if (event.key === "Enter") distance.blur();
      if (event.key === "Escape") closeAlignment();
    });
    el("map-scene-align-apply").addEventListener("click", () => void applyAlignment());
    el("map-scene-align-cancel").addEventListener("click", closeAlignment);
    el("map-scene-background-button").addEventListener("click", () => {
      closeSceneMenu();
      el("map-scene-background-file").click();
    });
    el("map-scene-background-file").addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      void uploadBackground(chronicleId, file);
    });
    for (const field of el("map-scene-scene-menu").querySelectorAll(".map-scene__number")) {
      field.addEventListener("change", () => void changeGrid());
      field.addEventListener("keydown", (event) => {
        if (event.key === "Enter") field.blur();
        if (event.key === "Escape") {
          showGrid();
          field.blur();
        }
      });
    }
    controlEvents?.abort();
    controlEvents = new AbortController();
    const { signal } = controlEvents;
    document.addEventListener("keydown", onKey, { signal });
    document.addEventListener("click", (event) => {
      if (!event.target.closest?.("#map-scene-scene-holder")) closeSceneMenu();
    }, { signal });
    document.addEventListener("pointerdown", (event) => {
      if (!event.target.closest?.(".map-scene__ctx")) closeContextMenu();
    }, { capture: true, signal });
  }

  ns.init = async function init() {
    const mine = ++generation;
    await closeCurrent();
    setMessage("");
    ns.lightPanel.init();
    ns.tokenDialog.init();
    ns.lightingSettings.init();
    ns.pinNote.init();

    const params = new URLSearchParams(global.location.hash.split("?")[1]);
    const chronicleId = params.get("chronicle") || localStorage.getItem("currentChronicleId");
    if (!chronicleId) {
      showEmpty("Elegí una crónica para ver sus escenas.");
      return;
    }
    try {
      await loadEngine();
    } catch (error) {
      console.error("map-scene:", error);
      showEmpty("No se pudo cargar el mapa.");
      return;
    }

    const wanted = sceneIdFromHash();
    let query = global.supabase.from("map_scenes").select("id, encounter_id").eq("chronicle_id", chronicleId);
    if (wanted) query = query.eq("id", wanted);
    const scenes = await query.order("created_at").limit(1);
    if (mine !== generation || !el("map-scene-title")) return;
    if (scenes.error) {
      console.error("map-scene: no se pudieron leer las escenas", scenes.error);
      showEmpty("No se pudieron leer las escenas.");
      return;
    }

    bindControls(chronicleId);
    const scene = scenes.data[0];
    if (!scene) {
      showEmpty(wanted ? "Este encuentro no está disponible." : "No hay encuentros disponibles.");
      return;
    }
    await openSceneById(scene, mine);
  };

  ns.destroy = async function destroy() {
    generation++;
    controlEvents?.abort();
    toolbar?.destroy();
    toolbar = null;
    await closeCurrent();
  };
})(window);
