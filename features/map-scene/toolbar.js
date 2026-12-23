// Dibuja la barra de herramientas del mapa a partir del catálogo (toolbar-catalog.js), con el
// marcado de la de Atlas VTT, así toma sus hojas de estilo (map-engine/dist/abn-map-engine.css):
//
// - la barra principal, flotando abajo en el centro (MainToolbar, ResponsiveToolbar, ToolGroup);
// - deshacer y rehacer a su izquierda (UndoRedoControls);
// - las barras de la herramienta elegida encima: sus modos y lo de cada modo (ToolOptionsBar);
// - el menú de opciones de cada herramienta (DropdownMenu y sus filas).
//
// No sabe qué hace cada botón: avisa a la pantalla (index.js) por `host`.
(function initMapSceneToolbar(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const PENDING = "Todavía no está conectada";
  const CHOICE_CLASS = "atlas-tool-bar__choice";
  let ids = 0;

  /**
   * @param host.main   la barra principal (`.atlas-main-toolbar`)
   * @param host.side   donde van deshacer y rehacer, a la izquierda de la barra
   * @param host.end    donde van las barras del rincón de la derecha (la chuleta de teclas)
   * @param host.sub    donde van las barras de la herramienta elegida, encima de la barra
   * @param host.state  lo elegido: `tool` y una entrada por cada `pick` del catálogo
   * @param host.choose(key, value)  se eligió una herramienta, un modo o una opción
   * @param host.act(id)         se apretó una acción suelta
   * @param host.enabled(id)     si una acción suelta tiene algo que hacer ahora (opcional)
   * @param host.value(id)       el valor de una fila de menú (interruptor, deslizador, segmentos)
   * @param host.change(id, value)   cambió una fila de menú
   * @param host.menu(id)        las secciones de un menú que arma la pantalla (`menuFrom`)
   * @param host.narratorView()  si se mira como narrador (y no como lo ven los jugadores)
   * @param host.setNarratorView(on)
   */
  ns.createToolbar = function createToolbar(host) {
    const catalog = ns.toolbarCatalog;
    const available = host.player ? catalog.playerTools : catalog.tools;
    const ui = ns.atlasControls;
    const node = ui.element;
    /** Los botones de la barra principal y de los lados, para ponerlos al día: `{ spec, face }`. */
    const tools = [];
    const sides = [];
    /** Las acciones de la barra que quedan prendidas o apagadas (`pressed` en el catálogo). */
    const switches = [];
    let viewSwitch = null;
    /** El menú abierto: `{ tool, holder, trigger, panel, rows }`. */
    let openMenu = null;
    /** Mientras se arrastra un deslizador nada se rearma: se le iría de la mano. */
    let dragging = false;
    /** Lo que pone al día cada botón con menú de las barras de la herramienta, y qué barras son (`barsKey`). */
    let barFaces = [];
    let barsKey = "";

    const subtitle = (spec) => (spec.ready ? spec.tip : [spec.tip, PENDING].filter(Boolean).join(" · "));

    function faceOf(spec, onClick, className) {
      const face = ui.toolButton({ icon: spec.icon, label: spec.label, shortcut: spec.key, subtitle: subtitle(spec), className, onClick });
      // Una función que la barra muestra pero el mapa todavía no hace.
      if (!spec.ready) face.node.dataset.pending = "";
      return face;
    }

    // --- Menús ---

    function closeMenu() {
      if (!openMenu) return;
      openMenu.panel.remove();
      openMenu.holder.dataset.state = "closed";
      openMenu.trigger.classList.remove("atlas-is-active");
      openMenu.trigger.setAttribute("aria-expanded", "false");
      openMenu = null;
    }

    /** Lo que va antes del nombre de una fila: su ícono, su color (`swatch`), su símbolo (`path`, una silueta de 512×512) o nada. */
    function rowMark(row) {
      if (row.swatch) {
        const dot = node("span", "atlas-tool-bar__dot map-scene__dot");
        dot.style.setProperty("--map-scene-dot", row.swatch);
        return dot;
      }
      if (row.path) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 512 512");
        svg.setAttribute("aria-hidden", "true");
        svg.classList.add("map-scene__glyph");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", row.path);
        svg.append(path);
        return svg;
      }
      return row.icon ? ui.icon(row.icon) : node("span");
    }

    function itemRow(row) {
      const id = row.item;
      const button = node("button", "btn btn--ghost btn--sm atlas-dropdown-menu-item");
      button.type = "button";
      const check = node("span", "atlas-dropdown-menu-item__check");
      button.append(check, rowMark(row), node("span", "", row.label));
      if (row.key) button.append(node("span", "atlas-dropdown-menu-item__shortcut", row.key));
      button.addEventListener("click", () => {
        closeMenu();
        host.act(id);
      });
      return {
        node: button,
        update() {
          button.disabled = !row.ready || host.enabled?.(id) === false;
          const chosen = host.value(id) === true;
          if (chosen !== !!check.firstChild) check.replaceChildren(...(chosen ? [ui.icon("check")] : []));
        },
      };
    }

    function toggleRow(row) {
      const id = row.toggle;
      const line = node("div", "atlas-dropdown-toggle-row");
      const label = node("span", "atlas-dropdown-toggle-row__label", row.label);
      label.id = `map-scene-row-${++ids}`;
      const control = ui.toggle({ labelledBy: label.id, onChange: (value) => host.change(id, value) });
      line.append(label, control.node);
      return {
        node: line,
        update() {
          const off = !row.ready || host.enabled?.(id) === false;
          line.classList.toggle("atlas-dropdown-toggle-row--disabled", off);
          control.update(!!host.value(id), off);
        },
      };
    }

    function sliderRow(row) {
      const id = row.slider;
      const line = node("div", "atlas-dropdown-slider-row");
      const head = node("div", "atlas-dropdown-slider-row__head");
      const label = node("span", "atlas-dropdown-label", row.label);
      label.id = `map-scene-row-${++ids}`;
      const shown = node("span", "atlas-dropdown-slider-row__value");
      head.append(label, shown);
      const show = (value) => {
        const off = !row.ready || host.enabled?.(id) === false;
        shown.textContent = host.format?.(id, value) ?? (row.format ? row.format(value) : `${value}${row.unit ?? "px"}`);
        control.update({ values: [value], min: row.min, max: row.max, step: row.step ?? 1, disabled: off, labels: [row.label] });
        line.classList.toggle("atlas-dropdown-slider-row--disabled", off);
      };
      const control = ui.slider({
        onPress: () => (dragging = true),
        onChange: (_, value) => {
          show(value);
          host.change(id, value);
          // El botón que abrió el menú puede mostrar lo que se regula (el puntito del pincel).
          barFaces.forEach((update) => update());
        },
        onCommit: () => {
          dragging = false;
          refresh();
        },
      });
      line.append(head, control.node);
      const update = () => show(host.value(id) ?? row.min);
      if (!row.colour) return { node: line, update };
      // El deslizador y, a su lado, el color de lo que regula (la luz ambiental).
      const pair = node("div", "atlas-scene-lighting__ambient");
      const colour = node("input", "atlas-swatch atlas-swatch--picker");
      colour.type = "color";
      colour.setAttribute("aria-label", row.colour.label);
      colour.disabled = !row.colour.ready;
      colour.addEventListener("input", () => host.change(row.colour.id, colour.value));
      ui.tooltip(colour, () => ({ label: row.colour.label, subtitle: row.colour.ready ? undefined : PENDING }));
      pair.append(line, colour);
      return {
        node: pair,
        update() {
          update();
          const value = host.value(row.colour.id);
          if (typeof value === "string" && document.activeElement !== colour) colour.value = value;
        },
      };
    }

    /** Una fila de colores bajo su nombre; el elegido lleva el tilde (`DropdownSwatchGrid` de Atlas). */
    function swatchesRow(row) {
      const id = row.swatches;
      const holder = node("div", "atlas-dropdown-swatches");
      holder.setAttribute("role", "group");
      const label = node("span", "atlas-dropdown-swatches__label", row.label);
      label.id = `map-scene-row-${++ids}`;
      holder.setAttribute("aria-labelledby", label.id);
      const grid = node("div", "atlas-swatch-grid");
      const buttons = row.options.map((option) => {
        const button = node("button", "atlas-swatch map-scene__swatch");
        button.type = "button";
        button.setAttribute("aria-label", option.label);
        button.style.setProperty("--map-scene-dot", option.value);
        button.addEventListener("click", () => host.change(id, option.value));
        ui.tooltip(button, () => ({ label: option.label }));
        grid.append(button);
        return { option, button };
      });
      holder.append(label, grid);
      if (row.hint) holder.append(node("span", "atlas-dropdown-swatches__hint", row.hint));
      return {
        node: holder,
        update() {
          const current = String(host.value(id) ?? "").toLowerCase();
          for (const { option, button } of buttons) {
            const chosen = option.value.toLowerCase() === current;
            button.classList.toggle("atlas-swatch--active", chosen);
            button.setAttribute("aria-pressed", String(chosen));
            if (chosen !== !!button.firstChild) button.replaceChildren(...(chosen ? [ui.icon("check", "atlas-swatch-check")] : []));
          }
        },
      };
    }

    /** Una fila de imágenes para elegir una (las texturas de la niebla); la elegida lleva el tilde, como los colores. */
    function picturesRow(row) {
      const id = row.pictures;
      const holder = node("div", "atlas-dropdown-swatches");
      holder.setAttribute("role", "group");
      holder.setAttribute("aria-label", row.label);
      const grid = node("div", "atlas-swatch-grid");
      const buttons = row.options.map((option) => {
        const button = node("button", "atlas-swatch map-scene__texture");
        button.type = "button";
        button.setAttribute("aria-label", option.label);
        button.style.setProperty("--map-scene-texture", `url("${host.picture(id, option.value)}")`);
        button.addEventListener("click", () => host.change(id, option.value));
        ui.tooltip(button, () => ({ label: option.label }));
        grid.append(button);
        return { option, button };
      });
      holder.append(grid);
      return {
        node: holder,
        update() {
          const current = host.value(id);
          for (const { option, button } of buttons) {
            const chosen = option.value === current;
            button.classList.toggle("atlas-swatch--active", chosen);
            button.setAttribute("aria-pressed", String(chosen));
            if (chosen !== !!button.firstChild) button.replaceChildren(...(chosen ? [ui.icon("check", "atlas-swatch-check")] : []));
          }
        },
      };
    }

    function segmentedRow(row) {
      const id = row.segmented;
      const control = ui.segmented({ label: row.label, options: row.options, onChange: (value) => host.change(id, value) });
      return { node: control.node, update: () => control.update(host.value(id), !row.ready || host.enabled?.(id) === false) };
    }

    /** Filas que van juntas, una al lado de la otra (el viento: su dirección y su velocidad). */
    function groupRow(row) {
      const holder = node("div", row.group);
      const inner = row.rows.map(menuRow);
      holder.append(...inner.map((part) => part.node));
      return { node: holder, update: () => inner.forEach((part) => part.update()) };
    }

    const menuRow = (row) => (row.group ? groupRow(row) : row.item ? itemRow(row) : row.toggle ? toggleRow(row) : row.slider ? sliderRow(row) : row.swatches ? swatchesRow(row) : row.pictures ? picturesRow(row) : segmentedRow(row));

    function toggleMenu(tool, holder, trigger) {
      const wasOpen = openMenu?.tool === tool;
      closeMenu();
      if (wasOpen) return;
      const panel = node("div", `atlas-dropdown-content atlas-dropdown-content--top atlas-dropdown-content--${tool.align ?? "left"}${tool.menuFrom ? " map-scene__bar-menu--long" : ""}`);
      const rows = [];
      for (const section of tool.menuFrom ? host.menu(tool.menuFrom) : tool.menu) {
        const block = node("div", `atlas-dropdown-section${section.look ? ` ${section.look}` : ""}`);
        if (section.title) block.append(node("div", "atlas-dropdown-label", section.title));
        for (const spec of section.rows) {
          const row = menuRow(spec);
          rows.push(row);
          block.append(row.node);
        }
        panel.append(block);
      }
      holder.append(panel);
      holder.dataset.state = "open";
      trigger.classList.add("atlas-is-active");
      trigger.setAttribute("aria-expanded", "true");
      openMenu = { tool, holder, trigger, panel, rows };
      refreshMenu();
    }

    /** Un menú abierto se pone al día en el lugar: no se rearma, así un interruptor no pierde el foco. */
    function refreshMenu() {
      if (!openMenu) return;
      openMenu.rows.forEach((row) => row.update());
      ui.drawIcons();
    }

    /** La flecha al lado de una herramienta, que abre su menú de opciones (DropdownMenu dentro de ToolGroup). */
    function menuOf(tool) {
      const holder = node("div", "atlas-dropdown-menu");
      holder.dataset.state = "closed";
      const trigger = node("button", "btn btn--ghost btn--icon atlas-dropdown-trigger btn--toolbar atlas-tool-group__chevron");
      trigger.type = "button";
      trigger.setAttribute("aria-haspopup", "menu");
      trigger.setAttribute("aria-expanded", "false");
      trigger.append(ui.icon("chevron-down"), node("span", "sr-only", tool.menuLabel));
      trigger.addEventListener("click", () => toggleMenu(tool, holder, trigger));
      holder.append(trigger);
      return holder;
    }

    // --- La barra principal y lo que va a sus lados ---

    function renderMain() {
      host.side.replaceChildren();
      host.end.replaceChildren();
      const slots = available.map((tool) => {
        const slot = node("div", "atlas-toolbar-item");
        slot.dataset.toolbarItem = tool.id;
        const content = node("div", "atlas-toolbar-item__content");
        const face = faceOf(tool, () => tool.action ? host.act(tool.id) : host.choose("tool", tool.id));
        if (!tool.action) tools.push({ spec: tool, face });
        else if (tool.pressed) switches.push({ spec: tool, face });
        if (tool.menu) {
          const group = node("div", "atlas-tool-group");
          group.append(face.node, menuOf(tool));
          content.append(group);
        } else content.append(face.node);
        slot.append(content);
        return slot;
      });

      if (host.player) {
        host.main.replaceChildren(...slots);
        return;
      }
      // El interruptor de la vista queda al final de la barra: encendido, se mira como narrador.
      const end = node("div", "atlas-toolbar-end");
      const name = node("span", "", "Vista del narrador");
      name.id = `map-scene-row-${++ids}`;
      name.hidden = true;
      viewSwitch = ui.toggle({ labelledBy: name.id, icons: { on: "eye", off: "eye-off" }, onChange: (on) => host.setNarratorView(on) });
      ui.tooltip(viewSwitch.node, () => ({ label: host.narratorView() ? "Ver como jugador" : "Volver al Narrador", subtitle: "D" }));
      end.append(name, viewSwitch.node);
      host.main.replaceChildren(...slots, end);

      const bar = node("div", "atlas-vtt-toolbar atlas-undo-redo-controls");
      for (const action of catalog.side) {
        const face = faceOf(action, () => host.act(action.id));
        sides.push({ spec: action, face });
        bar.append(face.node);
      }
      host.side.replaceChildren(bar);

      for (const action of catalog.end) {
        const own = node("div", "atlas-vtt-toolbar");
        const face = faceOf(action, () => host.act(action.id));
        sides.push({ spec: action, face });
        own.append(face.node);
        host.end.append(own);
      }
    }

    /** La opción que muestra una herramienta con modos: la elegida, o la primera. */
    function shownChoice(tool) {
      const choices = tool.faces ?? tool.modes.choices;
      return choices.find((choice) => choice.value === host.state[tool.face]) ?? choices[0];
    }

    // --- Las barras de la herramienta elegida ---

    function choiceButtons(spec, kind) {
      return spec.choices.map((choice) => {
        const face = faceOf(choice, () => host.choose(spec.pick, choice.value), kind === "choice" ? CHOICE_CLASS : undefined);
        const chosen = host.state[spec.pick] === choice.value;
        face.update({ active: chosen, pressed: chosen });
        return face.node;
      });
    }

    function switchButton(spec) {
      const face = faceOf(spec, () => host.change(spec.toggle, !host.value(spec.toggle)), CHOICE_CLASS);
      const on = !!host.value(spec.toggle) && !!spec.ready;
      face.update({ active: on, pressed: on, disabled: !spec.ready });
      // Apagado, otro dibujo: el ojo tachado de lo que los jugadores no ven.
      if (spec.iconOff) face.setFace(on ? spec.icon : spec.iconOff, spec.label);
      return face.node;
    }

    function barSlider(spec) {
      const holder = node("div", "map-scene__bar-slider");
      if (!spec.ready) holder.dataset.pending = "";
      const show = (value) => control.update({ values: [value], min: spec.min, max: spec.max, step: 1, disabled: !spec.ready, labels: [spec.label] });
      const control = ui.slider({
        onPress: () => (dragging = true),
        onChange: (_, value) => {
          show(value);
          host.change(spec.slider, value);
        },
        onCommit: () => (dragging = false),
      });
      show(host.value(spec.slider) ?? spec.min);
      ui.tooltip(holder, () => ({ label: spec.label, subtitle: subtitle(spec) }));
      holder.append(ui.icon(spec.icon), control.node);
      return [holder];
    }

    /** Un botón de la barra que abre sus opciones encima (`BarMenu` de Atlas). */
    function barMenu(spec) {
      const holder = node("div", "atlas-dropdown-menu");
      holder.dataset.state = "closed";
      const face = faceOf(spec, () => toggleMenu(spec, holder, face.node), CHOICE_CLASS);
      face.node.setAttribute("aria-haspopup", "menu");
      face.node.setAttribute("aria-expanded", "false");
      // El tamaño del pincel se muestra con un punto que crece con él (`BrushSizeDot` de Atlas).
      let dot = null;
      if (spec.sizeDot) {
        dot = node("span", "map-scene__size-dot");
        dot.setAttribute("aria-hidden", "true");
        face.button.firstElementChild.replaceWith(dot);
      }
      const update = () => {
        const off = !spec.ready || host.enabled?.(spec.id) === false;
        face.update({ disabled: off, subtitle: (off && host.hint?.(spec.id)) || subtitle(spec) || "" });
        if (off && openMenu?.tool === spec) closeMenu();
        if (!dot) return;
        const { slider, min, max } = spec.sizeDot;
        const share = Math.min(1, Math.max(0, ((host.value(slider) ?? min) - min) / (max - min)));
        dot.style.setProperty("--map-scene-size-dot", `${4 + share * 12}px`);
      };
      update();
      barFaces.push(update);
      holder.append(face.node);
      return holder;
    }

    function actionButtons(spec) {
      return (spec.actions || []).map((action) => {
        if (action.toggle) return switchButton(action);
        if (action.menu || action.menuFrom) return barMenu(action);
        const face = faceOf(action, () => host.act(action.id), CHOICE_CLASS);
        face.update({ disabled: !action.ready || host.enabled?.(action.id) === false });
        return face.node;
      });
    }

    const groupBreak = () => {
      const gap = node("span", "atlas-tool-bar__break");
      gap.setAttribute("aria-hidden", "true");
      return gap;
    };

    function renderSub() {
      if (dragging) return;
      const tool = available.find((candidate) => candidate.id === host.state.tool);
      // Las mismas barras con un menú abierto no se rearman: el menú sigue abierto mientras se cambian sus opciones, como en Atlas.
      const key = JSON.stringify([tool?.id, tool?.modes && host.state[tool.modes.pick], ...(tool?.bar || []).map((spec) => spec.pick && host.state[spec.pick])]);
      if (openMenu && host.sub.contains(openMenu.holder)) {
        if (key === barsKey) {
          barFaces.forEach((update) => update());
          return;
        }
        // El menú de un botón de estas barras se va con ellas.
        closeMenu();
      }
      barsKey = key;
      barFaces = [];
      const bars = [];
      if (tool?.modes) {
        const modes = node("div", "atlas-tool-bar atlas-tool-bar--modes");
        modes.setAttribute("role", "toolbar");
        modes.setAttribute("aria-label", tool.modes.label);
        modes.append(...choiceButtons(tool.modes, "mode"));
        const switches = tool.modes.switches || [];
        if (switches.length > 0) modes.append(groupBreak(), ...switches.map(switchButton));
        bars.push(modes);
      }
      const groups = tool?.bar || tool?.bars?.[host.state[tool.modes?.pick]] || [];
      if (groups.length > 0) {
        const own = node("div", "atlas-tool-bar atlas-tool-bar--tools");
        own.setAttribute("role", "toolbar");
        groups.forEach((spec, index) => {
          if (index > 0) own.append(groupBreak());
          // Un grupo puede tener sus opciones y, al lado, sus botones (las formas de la niebla y el tamaño del pincel).
          own.append(...(spec.slider ? barSlider(spec) : spec.pick ? [...choiceButtons(spec, "choice"), ...actionButtons(spec)] : actionButtons(spec)));
        });
        bars.push(own);
      }
      // Sin barras el lugar queda vacío de verdad: así Atlas no le guarda sitio.
      if (bars.length === 0) host.sub.replaceChildren();
      else {
        const holder = node("div", "atlas-tool-bars");
        holder.append(...bars);
        host.sub.replaceChildren(holder);
      }
    }

    function refresh() {
      for (const { spec, face } of tools) {
        const active = spec.id === host.state.tool;
        face.update({ active, pressed: active });
        if (!spec.face) continue;
        const choice = shownChoice(spec);
        face.setFace(choice.icon, choice.faceLabel ?? choice.label);
      }
      for (const { spec, face } of switches) {
        const on = !!host.value(spec.pressed);
        face.update({ active: on, pressed: on });
      }
      // Una acción conectada puede no tener nada que hacer ahora (nada que deshacer).
      for (const { spec, face } of sides) face.update({ disabled: !spec.ready || host.enabled?.(spec.id) === false });
      viewSwitch?.update(host.narratorView());
      renderSub();
      ui.dropStaleTooltip();
      refreshMenu();
      ui.drawIcons();
    }

    // Como en Atlas: apretar fuera del menú, o Escape, lo cierra.
    const onPointerDown = (event) => {
      if (openMenu && !openMenu.holder.contains(event.target)) closeMenu();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    renderMain();
    refresh();

    return {
      refresh,
      closeMenu,
      destroy() {
        closeMenu();
        ui.hideTooltip();
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      },
    };
  };
})(window);
