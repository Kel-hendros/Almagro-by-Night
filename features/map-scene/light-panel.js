// El panel de la luz que el narrador configura en el mapa: su tipo, color, alcances, haz,
// intensidad, parpadeo y cuándo alumbra.
//
// Qué renglones hay, qué dice cada uno y qué cambia lo dice el motor (`LightPanel`, que lo arma con
// la lógica del panel de luz de Atlas VTT). Acá solo se dibuja, y se pone al lado de la luz.
(function initMapSceneLightPanel(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const SVG = "http://www.w3.org/2000/svg";
  /** Las teclas que usan los controles del panel: no llegan a los atajos del mapa. */
  const OWN_KEYS = new Set([" ", "Enter", "Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

  /** El panel que se muestra, y cómo poner al día cada uno de sus renglones. */
  let drawn = null;

  const root = () => document.getElementById("map-scene-light-panel");
  const fieldOf = (id) => drawn?.panel.fields.find((field) => field.id === id);

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function lucide(name) {
    const icon = document.createElement("i");
    icon.dataset.lucide = name;
    return icon;
  }

  /** Un arrastre, de apretar a soltar, es un solo paso de deshacer. */
  function gestureOnPress(input) {
    input.addEventListener("pointerdown", () => {
      drawn?.panel.beginGesture();
      const end = () => {
        global.removeEventListener("pointerup", end);
        global.removeEventListener("pointercancel", end);
        drawn?.panel.endGesture();
      };
      global.addEventListener("pointerup", end);
      global.addEventListener("pointercancel", end);
    });
  }

  function rangeInput(id) {
    const input = element("input", "map-scene__light-slider");
    input.type = "range";
    gestureOnPress(input);
    input.addEventListener("input", () => fieldOf(id)?.set(Number(input.value)));
    input.addEventListener("change", () => fieldOf(id)?.settled?.());
    return input;
  }

  function syncRange(input, field) {
    input.min = String(field.min);
    input.max = String(field.max);
    input.step = String(field.step);
    input.value = String(field.value);
    input.disabled = !!field.disabled;
  }

  const builders = {
    kinds(field) {
      const row = element("div", "map-scene__light-kinds");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", field.label);
      const buttons = field.kinds.map((kind, index) => {
        const button = element("button", "map-scene__light-kind");
        button.type = "button";
        const glyph = document.createElementNS(SVG, "svg");
        glyph.setAttribute("viewBox", field.glyphBox);
        glyph.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("d", kind.glyph);
        glyph.append(path);
        button.append(glyph);
        button.addEventListener("click", () => fieldOf(field.id)?.kinds[index]?.pick());
        row.append(button);
        return button;
      });
      return {
        node: row,
        shape: `kinds:${field.kinds.map((kind) => kind.label).join(",")}`,
        update(next) {
          next.kinds.forEach((kind, index) => {
            buttons[index].title = kind.label;
            buttons[index].setAttribute("aria-label", kind.label);
            buttons[index].setAttribute("aria-pressed", String(kind.pressed));
          });
        },
      };
    },

    colour(field) {
      const row = element("div", "map-scene__light-colours");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", field.label);
      const buttons = field.swatches.map((swatch) => {
        const button = element("button", "map-scene__light-swatch");
        button.type = "button";
        button.title = swatch.label;
        button.setAttribute("aria-label", swatch.label);
        button.style.setProperty("--map-scene-swatch", swatch.value);
        button.addEventListener("click", () => fieldOf(field.id)?.set(swatch.value));
        row.append(button);
        return button;
      });
      const custom = element("label", "map-scene__light-swatch map-scene__light-swatch--custom");
      custom.title = field.customLabel;
      const picker = element("input");
      picker.type = "color";
      picker.setAttribute("aria-label", field.customLabel);
      // Todos los colores que se prueban con el selector abierto son un solo paso de deshacer.
      let picking = false;
      const end = () => {
        if (!picking) return;
        picking = false;
        drawn?.panel.endGesture();
      };
      picker.addEventListener("input", () => {
        if (!picking) {
          picking = true;
          drawn?.panel.beginGesture();
        }
        fieldOf(field.id)?.set(picker.value);
      });
      picker.addEventListener("change", end);
      picker.addEventListener("blur", end);
      custom.append(picker);
      row.append(custom);
      return {
        node: row,
        shape: `colour:${field.swatches.length}`,
        update(next) {
          const value = next.value.toLowerCase();
          next.swatches.forEach((swatch, index) => buttons[index].setAttribute("aria-pressed", String(swatch.value === value)));
          const isCustom = !next.swatches.some((swatch) => swatch.value === value);
          custom.classList.toggle("map-scene__light-swatch--active", isCustom);
          custom.style.setProperty("--map-scene-swatch", isCustom ? next.value : "transparent");
          if (/^#[0-9a-f]{6}$/.test(value) && picker.value !== value) picker.value = value;
        },
      };
    },

    range(field) {
      const row = element("div", "map-scene__light-field");
      const head = element("label", "map-scene__light-head");
      const label = element("span");
      const text = element("input", "map-scene__light-number");
      text.type = "text";
      text.inputMode = "decimal";
      text.autocomplete = "off";
      const unit = element("span", "map-scene__light-unit");
      head.append(label, text, unit);
      const slider = rangeInput(field.id);
      slider.setAttribute("aria-label", field.label);
      // Vale al terminar de escribir: un número a medias no llega a la luz.
      text.addEventListener("focus", () => text.select());
      text.addEventListener("change", () => {
        fieldOf(field.id)?.typed(text.value);
        // También si el alcance queda como estaba: se muestra el alcance, no lo escrito.
        const now = fieldOf(field.id);
        if (now) text.value = now.text;
      });
      row.append(head, slider);
      return {
        node: row,
        shape: "range",
        update(next) {
          label.textContent = next.label;
          unit.textContent = next.unit;
          if (document.activeElement !== text) text.value = next.text;
          syncRange(slider, next);
        },
      };
    },

    slider(field) {
      const row = element("div", "map-scene__light-field");
      const head = element("div", "map-scene__light-head");
      const label = element("span");
      const display = element("output", "map-scene__light-unit");
      head.append(label, display);
      const slider = rangeInput(field.id);
      row.append(head, slider);
      return {
        node: row,
        shape: "slider",
        update(next) {
          label.textContent = next.label;
          display.textContent = next.display;
          slider.setAttribute("aria-label", next.label);
          syncRange(slider, next);
        },
      };
    },

    select(field) {
      const row = element("label", "map-scene__light-head");
      const label = element("span");
      const select = element("select", "map-scene__light-select");
      select.addEventListener("change", () => fieldOf(field.id)?.set(select.value));
      row.append(label, select);
      let options = "";
      return {
        node: row,
        shape: "select",
        update(next) {
          label.textContent = next.label;
          const wanted = next.options.map((option) => `${option.value}=${option.label}`).join("|");
          if (wanted !== options) {
            options = wanted;
            select.replaceChildren(...next.options.map((option) => new Option(option.label, option.value)));
          }
          select.value = next.value;
        },
      };
    },

    toggle(field) {
      const row = element("label", "map-scene__light-head");
      const label = element("span");
      const box = element("input");
      box.type = "checkbox";
      box.addEventListener("change", () => fieldOf(field.id)?.set(box.checked));
      row.append(label, box);
      return {
        node: row,
        shape: "toggle",
        update(next) {
          label.textContent = next.label;
          box.checked = next.value;
        },
      };
    },
  };

  function actionsRow(panel) {
    const row = element("div", "map-scene__light-actions");
    panel.actions.forEach((action, index) => {
      const button = element("button", "map-scene__menu-row");
      button.type = "button";
      button.classList.toggle("map-scene__menu-row--danger", action.destructive);
      button.append(lucide(action.icon), element("span", "", action.label));
      button.addEventListener("click", () => drawn?.panel.actions[index]?.run());
      row.append(button);
    });
    return row;
  }

  const shapeOf = (panel) => `${panel.lightId}/${panel.fields.map((field) => field.id).join(",")}/${panel.actions.map((action) => action.label).join(",")}`;

  function build(panel, host) {
    const fields = panel.fields.map((field) => ({ id: field.id, ...builders[field.type](field) }));
    host.replaceChildren(...fields.map((field) => field.node), actionsRow(panel));
    host.setAttribute("aria-label", panel.title);
    global.lucide?.createIcons?.();
    return { fields, shape: shapeOf(panel) };
  }

  function place(host) {
    const at = drawn.panel.place({ width: host.offsetWidth, height: host.offsetHeight });
    host.style.setProperty("--map-scene-panel-x", `${at.x}px`);
    host.style.setProperty("--map-scene-panel-y", `${at.y}px`);
  }

  /** Muestra el panel, o lo saca con `null`. Con el mismo de antes, solo lo pone en su lugar. */
  function show(panel) {
    const host = root();
    if (!host) return;
    if (!panel) {
      drawn = null;
      host.classList.add("hidden");
      host.replaceChildren();
      return;
    }
    if (drawn?.panel !== panel) {
      const opening = !drawn;
      const built = drawn?.shape === shapeOf(panel) ? drawn : build(panel, host);
      drawn = { panel, fields: built.fields, shape: built.shape };
      panel.fields.forEach((field, index) => drawn.fields[index].update(field));
      host.classList.remove("hidden");
      // El foco entra al panel al abrirse, así Tab llega a su primer control.
      if (opening) host.focus({ preventScroll: true });
    }
    place(host);
  }

  function onKeyDown(event) {
    if (!drawn) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      drawn.panel.close();
    } else if (OWN_KEYS.has(event.key)) {
      event.stopPropagation();
    }
  }

  /** Engancha el panel de la pantalla que se acaba de cargar. */
  function init() {
    drawn = null;
    root()?.addEventListener("keydown", onKeyDown);
  }

  ns.lightPanel = { init, show };
})(window);
