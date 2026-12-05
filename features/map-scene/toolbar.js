// Dibuja la barra de herramientas del mapa a partir del catálogo (toolbar-catalog.js): la fila
// de herramientas, la sub barra de la herramienta elegida (sus modos y lo de cada modo) y los
// menús de opciones. No sabe qué hace cada botón: avisa a la pantalla (index.js) por `host`.
(function initMapSceneToolbar(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const PENDING = "Todavía no está conectada";

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function icon(name) {
    const element = document.createElement("i");
    element.dataset.lucide = name;
    return element;
  }

  function title(choice) {
    const parts = [choice.label];
    if (choice.key) parts[0] += ` (${choice.key})`;
    if (choice.tip) parts.push(choice.tip);
    if (!choice.ready) parts.push(PENDING);
    return parts.join(" · ");
  }

  function button(choice, withText) {
    const element = node("button", withText ? "map-scene__chip" : "btn-icon btn-icon--md");
    element.type = "button";
    element.title = title(choice);
    element.setAttribute("aria-label", choice.label);
    element.append(icon(choice.icon));
    if (withText) element.append(node("span", "", choice.label));
    if (!choice.ready) element.dataset.pending = "";
    return element;
  }

  /**
   * @param host.main, host.sub  dónde van la fila de herramientas y la sub barra
   * @param host.state           lo elegido: `tool` y una entrada por cada `pick` del catálogo
   * @param host.choose(key, value)  se eligió una herramienta, un modo o una opción
   * @param host.act(id)         se apretó una acción suelta
   * @param host.enabled(id)     si una acción suelta tiene algo que hacer ahora (opcional)
   * @param host.value(id)       el valor de una fila de menú (interruptor, deslizador, segmentos)
   * @param host.change(id, value)   cambió una fila de menú
   */
  ns.createToolbar = function createToolbar(host) {
    const catalog = ns.toolbarCatalog;
    let openMenu = null;

    function closeMenu() {
      if (!openMenu) return;
      openMenu.panel.remove();
      openMenu.trigger.setAttribute("aria-expanded", "false");
      openMenu = null;
    }

    function menuRow(row) {
      if (row.sep) return node("hr", "map-scene__menu-sep");
      if (row.heading) return node("div", "map-scene__menu-heading", row.heading);
      const id = row.item || row.toggle || row.slider || row.segmented;
      const line = node(row.item ? "button" : row.segmented ? "div" : "label", "map-scene__menu-row");
      if (!row.ready) {
        line.dataset.pending = "";
        line.title = PENDING;
      }
      if (row.item) {
        line.type = "button";
        line.disabled = !row.ready || host.enabled?.(id) === false;
        line.append(icon(row.icon), node("span", "", row.label));
        line.addEventListener("click", () => {
          closeMenu();
          host.act(id);
        });
      } else if (row.toggle) {
        const input = node("input");
        input.type = "checkbox";
        input.disabled = !row.ready;
        input.checked = !!host.value(id);
        input.addEventListener("change", () => host.change(id, input.checked));
        line.append(node("span", "", row.label), input);
      } else if (row.slider) {
        const input = node("input", "map-scene__range");
        const shown = node("span", "map-scene__menu-value");
        const show = () => (shown.textContent = `${input.value}${row.unit || ""}`);
        input.type = "range";
        input.min = String(row.min);
        input.max = String(row.max);
        input.disabled = !row.ready;
        input.value = String(host.value(id) ?? row.min);
        input.addEventListener("input", () => {
          show();
          host.change(id, Number(input.value));
        });
        // Mientras se arrastra el menú no se rearma (ver refreshMenu); al soltar, sí.
        input.addEventListener("change", () => {
          input.blur();
          refreshMenu();
        });
        show();
        line.append(node("span", "", row.label), input, shown);
      } else {
        line.classList.add("map-scene__segmented");
        line.setAttribute("role", "group");
        const chosen = host.value(id);
        for (const option of row.options) {
          const segment = node("button", "map-scene__segment", option.label);
          segment.type = "button";
          segment.disabled = !row.ready;
          segment.setAttribute("aria-pressed", String(option.value === chosen));
          segment.addEventListener("click", () => {
            host.change(id, option.value);
            refreshMenu();
          });
          line.append(segment);
        }
      }
      return line;
    }

    function fillMenu(panel, tool) {
      panel.replaceChildren(...tool.menu.map(menuRow));
      global.lucide?.createIcons?.();
    }

    /** Un menú abierto se vuelve a armar cuando cambia lo que muestra. */
    function refreshMenu() {
      if (!openMenu) return;
      const active = document.activeElement;
      if (active?.type === "range" && openMenu.panel.contains(active)) return;
      fillMenu(openMenu.panel, openMenu.tool);
    }

    function toggleMenu(tool, trigger, anchor) {
      const wasOpen = openMenu?.tool === tool;
      closeMenu();
      if (wasOpen) return;
      const panel = node("div", "map-scene__menu");
      panel.setAttribute("role", "menu");
      panel.setAttribute("aria-label", tool.menuLabel);
      fillMenu(panel, tool);
      anchor.append(panel);
      trigger.setAttribute("aria-expanded", "true");
      openMenu = { tool, trigger, panel };
    }

    function renderMain() {
      const tools = node("div", "map-scene__group");
      for (const tool of catalog.tools) {
        const anchor = node("div", "map-scene__anchor");
        const main = button(tool);
        main.dataset.tool = tool.id;
        main.addEventListener("click", () => host.choose("tool", tool.id));
        anchor.append(main);
        if (tool.menu) {
          const more = node("button", "map-scene__more");
          more.type = "button";
          more.title = tool.menuLabel;
          more.setAttribute("aria-label", tool.menuLabel);
          more.setAttribute("aria-haspopup", "menu");
          more.setAttribute("aria-expanded", "false");
          more.append(icon("chevron-down"));
          more.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleMenu(tool, more, anchor);
          });
          anchor.append(more);
        }
        tools.append(anchor);
      }
      const side = node("div", "map-scene__group");
      for (const action of catalog.side) {
        const element = button(action);
        element.dataset.action = action.id;
        element.disabled = !action.ready;
        element.addEventListener("click", () => host.act(action.id));
        side.append(element);
      }
      host.main.replaceChildren(tools, node("span", "map-scene__divider"), side);
    }

    function group(spec) {
      const element = node("div", "map-scene__group");
      if (spec.slider) {
        const input = node("input", "map-scene__range");
        input.type = "range";
        input.min = String(spec.min);
        input.max = String(spec.max);
        input.value = String(host.value(spec.slider) ?? spec.min);
        input.disabled = !spec.ready;
        input.title = title(spec);
        input.setAttribute("aria-label", spec.label);
        // Solo avisa: la barra no se rearma mientras se arrastra.
        input.addEventListener("input", () => host.change(spec.slider, Number(input.value)));
        element.append(icon(spec.icon), input);
        if (!spec.ready) element.dataset.pending = "";
      } else if (spec.pick) {
        element.setAttribute("role", "radiogroup");
        for (const choice of spec.choices) {
          const option = button(choice, spec.text);
          option.setAttribute("aria-pressed", String(host.state[spec.pick] === choice.value));
          option.addEventListener("click", () => host.choose(spec.pick, choice.value));
          element.append(option);
        }
      } else {
        for (const action of spec.actions || []) {
          const option = button(action);
          option.disabled = !action.ready || host.enabled?.(action.id) === false;
          option.addEventListener("click", () => host.act(action.id));
          element.append(option);
        }
      }
      return element;
    }

    function renderSub() {
      const tool = catalog.tools.find((candidate) => candidate.id === host.state.tool);
      const parts = [];
      if (tool?.modes) {
        const modes = group(tool.modes);
        modes.setAttribute("aria-label", tool.modes.label);
        for (const toggle of tool.modes.switches || []) {
          const element = button(toggle);
          element.disabled = !toggle.ready;
          element.setAttribute("aria-pressed", String(!!host.value(toggle.toggle)));
          element.addEventListener("click", () => host.change(toggle.toggle, !host.value(toggle.toggle)));
          modes.append(element);
        }
        parts.push(modes);
      }
      const bar = tool?.bar || tool?.bars?.[host.state[tool.modes?.pick]] || [];
      for (const spec of bar) parts.push(node("span", "map-scene__divider"), group(spec));
      host.sub.replaceChildren(...parts);
      host.sub.classList.toggle("hidden", parts.length === 0);
    }

    function refresh() {
      host.main.querySelectorAll("[data-tool]").forEach((element) => {
        element.setAttribute("aria-pressed", String(element.dataset.tool === host.state.tool));
      });
      // Una acción conectada puede no tener nada que hacer ahora (nada que deshacer).
      host.main.querySelectorAll("[data-action]").forEach((element) => {
        const action = catalog.side.find((candidate) => candidate.id === element.dataset.action);
        element.disabled = !action?.ready || host.enabled?.(action.id) === false;
      });
      renderSub();
      refreshMenu();
      global.lucide?.createIcons?.();
    }

    const onDocumentClick = (event) => {
      // Por el camino del clic y no por `contains`: un menú que se rearma al hacer clic ya no tiene adentro lo que se apretó.
      if (openMenu && !event.composedPath().includes(openMenu.panel)) closeMenu();
    };
    document.addEventListener("click", onDocumentClick);

    renderMain();
    refresh();

    return {
      refresh,
      closeMenu,
      destroy() {
        closeMenu();
        document.removeEventListener("click", onDocumentClick);
      },
    };
  };
})(window);
