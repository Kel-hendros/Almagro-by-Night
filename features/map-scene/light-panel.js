// El panel de la luz que el narrador configura en el mapa: su tipo, color, alcances, haz,
// intensidad, parpadeo y cuándo alumbra. También el de una zona de luz: su nombre, su luz ambiente
// por hora del día o a mano, y el color de esa luz (pixi/lighting/LightZonePopover.tsx de Atlas).
//
// Qué renglones hay, qué dice cada uno y qué cambia lo dice el motor (`LightPanel`, que lo arma con
// la lógica del panel de luz de Atlas VTT). Acá se dibuja con el marcado y las clases del panel de
// Atlas (pixi/lighting/LightPopover.tsx, LightEmissionFields.tsx, lightPopoverFields.tsx), así se
// ve con sus hojas de estilo, y se pone al lado de la luz.
(function initMapSceneLightPanel(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const SVG = "http://www.w3.org/2000/svg";
  /** Las teclas que usan los controles del panel: no llegan a los atajos del mapa. */
  const OWN_KEYS = new Set([" ", "Enter", "Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
  /** El panel de una zona se queda además con las de borrar: su nombre se escribe. */
  const ZONE_KEYS = new Set([...OWN_KEYS, "Backspace", "Delete"]);

  /** El panel que se muestra, y cómo poner al día cada uno de sus renglones. */
  let drawn = null;
  let ids = 0;

  const root = () => document.getElementById("map-scene-light-panel");
  const controls = () => ns.atlasControls;
  const fieldOf = (id) => drawn?.panel.fields.find((field) => field.id === id);
  const element = (...args) => controls().element(...args);

  /** Un arrastre, o el selector de color abierto, es un solo paso de deshacer. */
  const press = () => drawn?.panel.beginGesture();
  const release = () => drawn?.panel.endGesture();

  /**
   * Cómo se dibuja cada renglón de una luz. Los usa este panel y el diálogo de un token, para la
   * luz que lleva: `fieldOf(id)` da el renglón como está ahora, y `press` y `release` rodean un
   * arrastre o el selector de color abierto.
   */
  function makeBuilders(fieldOf, press, release) {
    /** Un deslizador con su nombre y su valor al lado (`SliderField` de Atlas). `read()` da el del panel de ahora. */
    function sliderField(read) {
      const row = element("div", "atlas-light-panel__slider");
      const head = element("div", "atlas-light-panel__slider-head");
      const label = element("span");
      label.id = `map-scene-light-${++ids}`;
      const display = element("output");
      display.setAttribute("aria-hidden", "true");
      head.append(label, display);
      const slider = controls().slider({
        onPress: press,
        onChange: (_, value) => read()?.set(value),
        onCommit: () => {
          release();
          read()?.settled?.();
        },
      });
      row.append(head, slider.node);
      return {
        node: row,
        update(next) {
          label.textContent = next.label;
          display.textContent = next.display;
          slider.update({ values: [next.value], min: next.min, max: next.max, step: next.step, disabled: next.disabled, labels: [next.label] });
        },
      };
    }

    /** Un renglón con su nombre a la izquierda y un control a la derecha. */
    function labelledRow(make) {
      const row = element("div", "atlas-light-popover__flicker");
      const label = element("span");
      label.id = `map-scene-light-${++ids}`;
      const control = make(label.id);
      row.append(label, control.node);
      return { row, label, control };
    }

    const builders = {
      kinds(field) {
        const row = element("div", "atlas-light-popover__kinds");
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", field.label);
        const buttons = field.kinds.map((kind, index) => {
          const button = element("button", "atlas-light-kind");
          button.type = "button";
          const glyph = document.createElementNS(SVG, "svg");
          glyph.setAttribute("class", "atlas-light-glyph");
          glyph.setAttribute("viewBox", field.glyphBox);
          glyph.setAttribute("aria-hidden", "true");
          const path = document.createElementNS(SVG, "path");
          path.setAttribute("d", kind.glyph);
          path.setAttribute("fill", "currentColor");
          glyph.append(path);
          button.append(glyph);
          button.addEventListener("click", () => fieldOf(field.id)?.kinds[index]?.pick());
          row.append(button);
          return button;
        });
        return {
          node: row,
          update(next) {
            row.style.setProperty("--atlas-light-badge", next.badge);
            row.style.setProperty("--atlas-light-tint", next.tint);
            next.kinds.forEach((kind, index) => {
              buttons[index].title = kind.label;
              buttons[index].setAttribute("aria-label", kind.label);
              buttons[index].setAttribute("aria-pressed", String(kind.pressed));
            });
          },
        };
      },

      colour(field) {
        const group = element("div", "atlas-dropdown-swatches");
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", field.label);
        const grid = element("div", "atlas-swatch-grid");
        const buttons = field.swatches.map((swatch) => {
          const button = element("button", "atlas-swatch");
          button.type = "button";
          button.title = swatch.label;
          button.setAttribute("aria-label", swatch.label);
          button.style.setProperty("--map-scene-swatch", swatch.value);
          button.addEventListener("click", () => fieldOf(field.id)?.set(swatch.value));
          grid.append(button);
          return button;
        });
        // La última celda abre el selector del sistema: un espectro hasta que se elige un color propio.
        const custom = element("span", "atlas-swatch atlas-swatch--custom");
        custom.title = field.customLabel;
        const picker = element("input");
        picker.type = "color";
        picker.setAttribute("aria-label", field.customLabel);
        // Todos los colores que se prueban con el selector abierto son un solo paso de deshacer.
        let picking = false;
        const end = () => {
          if (!picking) return;
          picking = false;
          release();
        };
        picker.addEventListener("input", () => {
          if (!picking) {
            picking = true;
            press();
          }
          fieldOf(field.id)?.set(picker.value);
        });
        picker.addEventListener("change", end);
        picker.addEventListener("blur", end);
        custom.append(picker);
        // Una medición solo toma los colores comunes (`MEASURE_COLOR_SWATCHES` de Atlas).
        if (field.customLabel) grid.append(custom);
        group.append(grid);
        return {
          node: group,
          update(next) {
            const value = next.value.toLowerCase();
            next.swatches.forEach((swatch, index) => {
              const active = swatch.value.toLowerCase() === value;
              const button = buttons[index];
              button.setAttribute("aria-pressed", String(active));
              if (button.classList.contains("atlas-swatch--active") === active) return;
              button.classList.toggle("atlas-swatch--active", active);
              button.replaceChildren(...(active ? [controls().icon("check", "atlas-swatch-check")] : []));
            });
            const isCustom = !!next.customLabel && !next.swatches.some((swatch) => swatch.value.toLowerCase() === value);
            custom.classList.toggle("atlas-swatch--active", isCustom);
            if (isCustom) custom.style.setProperty("--map-scene-swatch", next.value);
            else custom.style.removeProperty("--map-scene-swatch");
            if (/^#[0-9a-f]{6}$/.test(value) && picker.value !== value) picker.value = value;
          },
        };
      },

      ranges(field) {
        const row = element("div", "atlas-light-popover__field");
        const inputs = element("div", "atlas-light-popover__ranges");
        const typed = field.ranges.map((_, index) => {
          const label = element("label", "atlas-light-popover__range");
          const name = element("span");
          const text = element("input");
          text.type = "text";
          text.inputMode = "decimal";
          text.autocomplete = "off";
          text.id = `map-scene-light-${++ids}`;
          label.htmlFor = text.id;
          // Vale al terminar de escribir (Enter, o salir del campo): un número a medias no llega a la luz.
          const commit = () => {
            fieldOf(field.id)?.ranges[index]?.typed(text.value);
            // También si el alcance queda como estaba: se muestra el alcance, no lo escrito.
            const now = fieldOf(field.id)?.ranges[index];
            if (now) text.value = now.text;
          };
          text.addEventListener("focus", () => text.select());
          text.addEventListener("blur", commit);
          text.addEventListener("keydown", (event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            commit();
          });
          label.append(name, text);
          inputs.append(label);
          return { name, text };
        });
        const unit = element("span", "atlas-light-popover__unit");
        inputs.append(unit);
        const slider = controls().slider({
          onPress: press,
          onChange: (index, value) => fieldOf(field.id)?.set(index, value),
          onCommit: release,
        });
        row.append(inputs, slider.node);
        return {
          node: row,
          update(next) {
            next.ranges.forEach((range, index) => {
              typed[index].name.textContent = range.label;
              if (document.activeElement !== typed[index].text) typed[index].text.value = range.text;
            });
            unit.textContent = next.unit;
            unit.classList.toggle("hidden", !next.unit);
            slider.update({ values: next.values, min: next.min, max: next.max, step: next.step, labels: next.labels });
          },
        };
      },

      beam(field) {
        const row = element("div", "atlas-light-popover__beam");
        const sliders = field.sliders.map((_, index) => sliderField(() => fieldOf(field.id)?.sliders[index]));
        row.append(...sliders.map((slider) => slider.node));
        return {
          node: row,
          update(next) {
            next.sliders.forEach((slider, index) => sliders[index].update(slider));
          },
        };
      },

      slider(field) {
        return sliderField(() => fieldOf(field.id));
      },

      select(field) {
        const { row, label, control } = labelledRow((labelledBy) => controls().select({ labelledBy, onChange: (value) => fieldOf(field.id)?.set(value) }));
        return {
          node: row,
          update(next) {
            label.textContent = next.label;
            control.update({ value: next.value, options: next.options });
          },
        };
      },

      toggle(field) {
        const { row, label, control } = labelledRow((labelledBy) => controls().toggle({ labelledBy, onChange: (value) => fieldOf(field.id)?.set(value) }));
        // Apagado, dice por qué al dejarle el puntero encima (`SwitchRow` de Atlas).
        controls().tooltip(control.node, () => ({ label: fieldOf(field.id)?.hint ?? "" }));
        return {
          node: row,
          update(next) {
            label.textContent = next.label;
            control.update(next.value, !!next.disabled);
          },
        };
      },

      /** El nombre de una zona (`ZoneName` de Atlas): vale con Enter o al salir del campo; vacío lo quita. */
      text(field) {
        const label = element("label", "atlas-light-popover__range");
        const name = element("span");
        const input = element("input");
        input.type = "text";
        input.autocomplete = "off";
        input.id = `map-scene-light-${++ids}`;
        label.htmlFor = input.id;
        let current = "";
        const commit = () => {
          const next = input.value.trim();
          input.value = next;
          if (next !== current) fieldOf(field.id)?.set(next === "" ? undefined : next);
        };
        input.addEventListener("blur", commit);
        input.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          commit();
        });
        label.append(name, input);
        return {
          node: label,
          update(next) {
            name.textContent = next.label;
            input.placeholder = next.placeholder;
            current = next.value;
            if (document.activeElement !== input) input.value = next.value;
          },
        };
      },

      segmented(field) {
        const control = controls().segmented({ label: field.label, options: field.options, onChange: (value) => fieldOf(field.id)?.set(value) });
        control.node.classList.add("atlas-segmented--fit");
        // Con el nombre arriba, como una opción de los ajustes de la escena (`SettingChoiceRow` de Atlas).
        let node = control.node;
        if (field.shown) {
          node = element("div", "map-scene__setting-choice");
          node.append(element("span", "atlas-edit-token__label", field.label), control.node);
        }
        return {
          node,
          update(next) {
            control.update(next.value, !!next.disabled);
          },
        };
      },

      /** Un interruptor de los ajustes de la escena, con lo que hace ahora debajo de su nombre (`SettingToggleRow` de Atlas). */
      setting(field) {
        const node = element("div", "atlas-edit-token__switch-row");
        const text = element("div", "atlas-edit-token__field");
        const label = element("span", "atlas-edit-token__label");
        label.id = `map-scene-light-${++ids}`;
        const hint = element("span", "atlas-edit-token__hint");
        text.append(label, hint);
        const toggle = controls().toggle({ labelledBy: label.id, onChange: (value) => fieldOf(field.id)?.set(value) });
        node.append(text, toggle.node);
        return {
          node,
          update(next) {
            label.textContent = next.label;
            hint.textContent = next.hint ?? "";
            hint.classList.toggle("hidden", !next.hint);
            toggle.update(next.value, next.disabled);
          },
        };
      },

      /** Un color del selector del sistema, con su nombre (`ColourRow` de Atlas). */
      picker(field) {
        const node = element("div", "atlas-edit-token__switch-row");
        const label = element("span", "atlas-edit-token__label");
        label.id = `map-scene-light-${++ids}`;
        const side = element("div", "map-scene__setting-side");
        const clear = field.clear ? element("button", "btn btn--ghost btn--sm", field.clear.label) : null;
        if (clear) {
          clear.type = "button";
          clear.addEventListener("click", () => fieldOf(field.id)?.clear?.run());
          side.append(clear);
        }
        const picker = element("input", "atlas-swatch atlas-swatch--picker");
        picker.type = "color";
        picker.setAttribute("aria-labelledby", label.id);
        picker.addEventListener("input", () => fieldOf(field.id)?.set(picker.value));
        side.append(picker);
        node.append(label, side);
        return {
          node,
          update(next) {
            label.textContent = next.label;
            picker.disabled = next.disabled;
            const value = next.value.toLowerCase();
            if (/^#[0-9a-f]{6}$/.test(value) && picker.value !== value) picker.value = value;
            if (clear && next.clear) clear.disabled = next.clear.disabled;
          },
        };
      },

      /** Un botón que hace algo con la escena. */
      button(field) {
        const node = element("div", "atlas-setting-actions");
        const button = element("button", "btn btn--ghost btn--sm");
        button.type = "button";
        button.append(controls().icon(field.icon), element("span", "", field.label));
        button.addEventListener("click", () => fieldOf(field.id)?.run());
        node.append(button);
        return {
          node,
          update(next) {
            button.disabled = next.disabled;
          },
        };
      },

      /** La luz ambiente de una zona, con el color de esa luz al lado (`ZoneColour` de Atlas). */
      ambient(field) {
        const row = element("div", "atlas-light-popover__ambient");
        const slider = sliderField(() => fieldOf(field.id)?.slider);
        const picker = element("input", "atlas-swatch atlas-swatch--picker");
        picker.type = "color";
        // Todos los colores que se prueban con el selector abierto son un solo paso de deshacer.
        let picking = false;
        const end = () => {
          if (!picking) return;
          picking = false;
          release();
        };
        picker.addEventListener("input", () => {
          if (!picking) {
            picking = true;
            press();
          }
          fieldOf(field.id)?.setColour(picker.value);
        });
        picker.addEventListener("change", end);
        picker.addEventListener("blur", end);
        controls().tooltip(picker, () => ({ label: fieldOf(field.id)?.colourLabel ?? "" }));
        row.append(slider.node, picker);
        return {
          node: row,
          update(next) {
            slider.update(next.slider);
            picker.setAttribute("aria-label", next.colourLabel);
            const value = next.colour.toLowerCase();
            if (/^#[0-9a-f]{6}$/.test(value) && picker.value !== value) picker.value = value;
          },
        };
      },
    };
    return builders;
  }

  const builders = makeBuilders(fieldOf, press, release);

  /** Arma los renglones en sus secciones: los sueltos arriba; los de una misma sección, juntos bajo una línea. */
  function layout(panelFields, using) {
    const fields = panelFields.map((field) => ({ section: field.section, ...using[field.type](field) }));
    const nodes = [];
    let section = null;
    for (const field of fields) {
      if (field.section === 0) {
        nodes.push(field.node);
        continue;
      }
      if (section?.number !== field.section) {
        section = { number: field.section, node: element("div", "atlas-light-popover__section") };
        nodes.push(section.node);
      }
      section.node.append(field.node);
    }
    return { fields, nodes };
  }

  /** De qué están hechos unos renglones: mientras no cambie, se ponen al día sin armarlos de nuevo. */
  const fieldsShape = (fields) => fields.map((field) => `${field.id}:${field.type}:${field.section}:${(field.kinds || field.ranges || field.sliders || []).length}`).join("/");

  function actionsRow(panel) {
    const row = element("div", "atlas-light-popover__section atlas-light-popover__actions");
    // En el de una zona, Eliminar va a la derecha, como en Atlas.
    // También en el de una medición que no tiene más que Eliminar.
    if (panel.variant === "zone" || (panel.variant === "measure" && panel.actions.length === 1)) row.append(element("span"));
    const buttons = panel.actions.map((action, index) => {
      const button = element("button", "btn btn--ghost btn--sm");
      button.type = "button";
      button.classList.toggle("atlas-light-popover__delete", action.destructive);
      button.append(controls().icon(action.icon), element("span", "", action.label));
      button.addEventListener("click", () => drawn?.panel.actions[index]?.run());
      // Un botón apagado no recibe el puntero: el cartel que dice por qué va en lo que lo envuelve.
      const wrap = element("span");
      wrap.append(button);
      controls().tooltip(wrap, () => ({ label: drawn?.panel.actions[index]?.tip ?? "" }));
      row.append(wrap);
      return button;
    });
    return { row, buttons };
  }

  /** De qué está hecho el panel: mientras no cambie, se pone al día sin armarlo de nuevo. */
  const shapeOf = (panel) =>
    [panel.lightId, panel.heading ?? "", panel.variant ?? "", fieldsShape(panel.fields), ...panel.actions.map((action) => action.label)].join("/");

  function build(panel, host) {
    const { fields, nodes } = layout(panel.fields, builders);
    const actions = actionsRow(panel);
    if (panel.heading) nodes.unshift(element("div", "atlas-light-popover__heading", panel.heading));
    host.replaceChildren(...nodes, actions.row);
    host.classList.toggle("atlas-light-popover--zone", panel.variant === "zone");
    // Por esta clase sabe la regla de Atlas que un clic es en el panel de una medición (`MeasureHandleInteraction`).
    host.classList.toggle("atlas-measure-popover", panel.variant === "measure");
    host.setAttribute("aria-label", panel.title);
    return { fields, buttons: actions.buttons, shape: shapeOf(panel) };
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
      drawn = { panel, fields: built.fields, buttons: built.buttons, shape: built.shape };
      panel.fields.forEach((field, index) => drawn.fields[index].update(field));
      panel.actions.forEach((action, index) => (drawn.buttons[index].disabled = !!action.disabled));
      host.classList.remove("hidden");
      controls().drawIcons();
      // El foco entra al panel de una luz al abrirse, así Tab llega a su primer control. El de una
      // zona lo deja en el mapa, como en Atlas: Suprimir borra la zona abierta.
      if (opening && panel.variant !== "zone") host.focus({ preventScroll: true });
    }
    place(host);
  }

  function onKeyDown(event) {
    if (!drawn) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      drawn.panel.close();
    } else if ((drawn.panel.variant === "zone" ? ZONE_KEYS : OWN_KEYS).has(event.key)) {
      event.stopPropagation();
    }
  }

  /** Engancha el panel de la pantalla que se acaba de cargar. */
  function init() {
    drawn = null;
    root()?.addEventListener("keydown", onKeyDown);
  }

  ns.lightPanel = { init, show, makeBuilders, layout, fieldsShape };
})(window);
