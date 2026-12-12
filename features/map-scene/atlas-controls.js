// Los controles de Atlas VTT que la pantalla del mapa dibuja: el deslizador, la lista para elegir,
// el interruptor, el botón de una barra, la elección en segmentos y el cartel de un botón.
//
// En Atlas son componentes de React (packages/components/primitives: slider.tsx, Select.tsx,
// Toggle.tsx, ToolButton.tsx, SegmentedControl.tsx, tooltip.tsx). Acá se arma el mismo marcado con el DOM, con las mismas clases, así se ven con las
// hojas de estilo de Atlas (map-engine/dist/abn-map-engine.css), y se comportan igual.
//
// Cada uno devuelve `{ node, update(...) }`: el elemento para poner en la pantalla y cómo ponerlo
// al día sin armarlo de nuevo.
(function initMapSceneAtlasControls(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /** Un ícono de Atlas: lo dibuja el motor, con la versión de Lucide que usa Atlas (`drawIcons`). */
  function icon(name, className) {
    const node = element("i", className);
    node.dataset.atlasIcon = name;
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  /** Dibuja los íconos que se hayan puesto en la pantalla desde la última vez. */
  const drawIcons = () => global.ABNMapEngine?.drawAtlasIcons?.();

  /**
   * Un deslizador con una punta por valor: con dos, las puntas no se cruzan. Arrastrar o hacer
   * clic en la pista mueve la punta más cercana; las flechas mueven la que tiene el foco.
   *
   * - `onChange(index, value)`: una punta se movió.
   * - `onPress()`: empieza un arrastre; `onCommit()`: se soltó, o una tecla la movió.
   */
  function slider({ onChange, onPress, onCommit }) {
    const root = element("span", "slider-root");
    root.dataset.orientation = "horizontal";
    const track = element("span", "slider-track");
    const range = element("span", "slider-range");
    track.append(range);
    root.append(track);
    let state = { values: [0], min: 0, max: 1, step: 1, disabled: false, labels: [] };
    let thumbs = [];

    const share = (value) => (state.max > state.min ? ((value - state.min) / (state.max - state.min)) * 100 : 0);
    const snapped = (value) => {
      const steps = Math.round((value - state.min) / state.step);
      // Sin los decimales de más que dejan las cuentas con pasos como 0,05.
      const places = (String(state.step).split(".")[1] || "").length;
      return Number(Math.min(state.max, Math.max(state.min, state.min + steps * state.step)).toFixed(places));
    };
    /** El valor para la punta `index`, sin pasar a sus vecinas. */
    const bounded = (index, value) => Math.min(state.values[index + 1] ?? state.max, Math.max(state.values[index - 1] ?? state.min, snapped(value)));

    function move(index, value) {
      const next = bounded(index, value);
      if (next !== state.values[index]) onChange(index, next);
    }

    function draw() {
      const { values } = state;
      const shares = values.map(share);
      // Con una punta, lo lleno va del principio a ella; con dos, de una a la otra.
      range.style.setProperty("--atlas-slider-from", `${values.length > 1 ? Math.min(...shares) : 0}%`);
      range.style.setProperty("--atlas-slider-to", `${100 - Math.max(...shares)}%`);
      thumbs.forEach((thumb, index) => {
        thumb.wrap.style.setProperty("--atlas-slider-at", String(shares[index]));
        thumb.node.setAttribute("aria-valuemin", String(state.min));
        thumb.node.setAttribute("aria-valuemax", String(state.max));
        thumb.node.setAttribute("aria-valuenow", String(values[index]));
        if (state.labels[index]) thumb.node.setAttribute("aria-label", state.labels[index]);
        thumb.node.tabIndex = state.disabled ? -1 : 0;
        thumb.node.toggleAttribute("data-disabled", state.disabled);
        thumb.node.setAttribute("aria-disabled", String(state.disabled));
      });
      root.toggleAttribute("data-disabled", state.disabled);
    }

    function thumb(index) {
      const wrap = element("span", "map-scene__slider-thumb");
      const node = element("span", "slider-thumb");
      node.setAttribute("role", "slider");
      node.setAttribute("aria-orientation", "horizontal");
      node.addEventListener("keydown", (event) => {
        if (state.disabled) return;
        const big = state.step * 10;
        const to = {
          ArrowRight: state.values[index] + state.step,
          ArrowUp: state.values[index] + state.step,
          ArrowLeft: state.values[index] - state.step,
          ArrowDown: state.values[index] - state.step,
          PageUp: state.values[index] + big,
          PageDown: state.values[index] - big,
          Home: state.min,
          End: state.max,
        }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        move(index, to);
        onCommit?.();
      });
      wrap.append(node);
      return { wrap, node };
    }

    const valueAt = (clientX) => {
      const box = track.getBoundingClientRect();
      return state.min + (box.width > 0 ? (clientX - box.left) / box.width : 0) * (state.max - state.min);
    };

    root.addEventListener("pointerdown", (event) => {
      if (state.disabled || event.button !== 0) return;
      event.preventDefault();
      const value = valueAt(event.clientX);
      // La punta más cercana; entre dos encimadas, la que puede ir para ese lado.
      let index = 0;
      state.values.forEach((current, at) => {
        const nearer = Math.abs(current - value) < Math.abs(state.values[index] - value);
        const tied = Math.abs(current - value) === Math.abs(state.values[index] - value) && value > current;
        if (nearer || tied) index = at;
      });
      onPress?.();
      thumbs[index].node.focus({ preventScroll: true });
      move(index, value);
      const drag = (moved) => move(index, valueAt(moved.clientX));
      const end = () => {
        global.removeEventListener("pointermove", drag);
        global.removeEventListener("pointerup", end);
        global.removeEventListener("pointercancel", end);
        onCommit?.();
      };
      global.addEventListener("pointermove", drag);
      global.addEventListener("pointerup", end);
      global.addEventListener("pointercancel", end);
    });

    return {
      node: root,
      update(next) {
        state = { labels: [], disabled: false, ...next };
        if (thumbs.length !== state.values.length) {
          thumbs.forEach((old) => old.wrap.remove());
          thumbs = state.values.map((_, index) => thumb(index));
          root.append(...thumbs.map((made) => made.wrap));
        }
        draw();
      },
    };
  }

  /** Una lista para elegir una opción, con la apariencia de Atlas en vez de la del sistema. */
  function select({ labelledBy, onChange }) {
    const root = element("div", "atlas-select");
    const trigger = element("button", "atlas-select-trigger");
    trigger.type = "button";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-labelledby", labelledBy);
    trigger.setAttribute("aria-expanded", "false");
    const shown = element("span", "atlas-select-value");
    trigger.append(shown, icon("chevron-down", "atlas-select-chevron"));
    root.append(trigger);
    let state = { value: "", options: [] };
    let list = null;

    const onOutside = (event) => {
      if (!root.contains(event.target)) close(false);
    };

    function close(refocus) {
      if (!list) return;
      list.remove();
      list = null;
      root.classList.remove("atlas-open");
      trigger.classList.remove("atlas-open");
      trigger.querySelector(".atlas-select-chevron")?.classList.remove("atlas-rotated");
      trigger.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", onOutside);
      if (refocus) trigger.focus();
    }

    function pick(value) {
      close(true);
      if (value !== state.value) onChange(value);
    }

    function open() {
      list = element("div", "atlas-select-content");
      list.setAttribute("role", "listbox");
      list.setAttribute("aria-labelledby", labelledBy);
      for (const option of state.options) {
        const row = element("button", "atlas-select-option");
        row.type = "button";
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(option.value === state.value));
        row.classList.toggle("atlas-selected", option.value === state.value);
        row.append(element("span", "atlas-select-option-text", option.label), icon("check", "atlas-select-check"));
        row.addEventListener("click", () => pick(option.value));
        list.append(row);
      }
      list.addEventListener("keydown", (event) => {
        const rows = [...list.querySelectorAll('[role="option"]')];
        const at = rows.indexOf(document.activeElement);
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step !== undefined) {
          event.preventDefault();
          rows[Math.min(rows.length - 1, Math.max(0, at + step))]?.focus();
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          rows[event.key === "Home" ? 0 : rows.length - 1]?.focus();
        } else if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          // La lista se cerró con esta tecla: no cierra también lo que la contiene.
          event.stopPropagation();
          close(true);
        }
      });
      root.append(list);
      drawIcons();
      // Hacia arriba si abajo no entra.
      list.classList.toggle("atlas-select-content--up", list.getBoundingClientRect().bottom > global.innerHeight - 8);
      root.classList.add("atlas-open");
      trigger.classList.add("atlas-open");
      trigger.querySelector(".atlas-select-chevron")?.classList.add("atlas-rotated");
      trigger.setAttribute("aria-expanded", "true");
      list.querySelector('[aria-selected="true"]')?.focus();
      document.addEventListener("pointerdown", onOutside);
    }

    trigger.addEventListener("click", () => (list ? close(true) : open()));
    // Cerrada, las flechas pasan a la opción de al lado.
    trigger.addEventListener("keydown", (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      if (list) return;
      const at = state.options.findIndex((option) => option.value === state.value);
      const next = state.options[Math.min(state.options.length - 1, Math.max(0, at + step))];
      if (next && next.value !== state.value) onChange(next.value);
    });

    return {
      node: root,
      update(next) {
        state = next;
        shown.textContent = next.options.find((option) => option.value === next.value)?.label ?? "";
      },
    };
  }

  /**
   * Un interruptor: un clic, Enter o Espacio lo cambian. `icons` dice qué ícono lleva encendido y
   * apagado (sin dato, una tilde y una cruz, como en Atlas).
   */
  function toggle({ labelledBy, onChange, icons = { on: "check", off: "x" } }) {
    const root = element("div", "atlas-toggle");
    root.setAttribute("role", "switch");
    root.setAttribute("aria-labelledby", labelledBy);
    root.tabIndex = 0;
    const track = element("div");
    const thumb = element("div");
    track.append(thumb);
    root.append(track);
    let value = false;
    let disabled = false;
    root.addEventListener("click", () => {
      if (!disabled) onChange(!value);
    });
    root.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!disabled) onChange(!value);
    });
    return {
      node: root,
      /** `off`: se muestra pero no se puede cambiar. */
      update(next, off = false) {
        disabled = off;
        root.classList.toggle("atlas-toggle--disabled", off);
        if (off) root.setAttribute("aria-disabled", "true");
        else root.removeAttribute("aria-disabled");
        if (thumb.firstChild && value === !!next) return;
        value = !!next;
        const state = value ? "on" : "off";
        root.setAttribute("aria-checked", String(value));
        track.className = `atlas-toggle__switch atlas-toggle__switch--${state}`;
        thumb.className = `atlas-toggle__thumb atlas-toggle__thumb--${state}`;
        thumb.replaceChildren(icon(value ? icons.on : icons.off, "atlas-toggle__icon"));
        drawIcons();
      },
    };
  }

  // --- El cartel de un botón (tooltip.tsx): aparece arriba del botón al dejarle el puntero encima ---

  const TOOLTIP_DELAY_MS = 300;
  const TOOLTIP_GAP = 10;
  let shownTip = null;
  let tipTarget = null;
  let tipTimer = 0;

  function hideTooltip() {
    clearTimeout(tipTimer);
    shownTip?.remove();
    shownTip = null;
    tipTarget = null;
  }

  /** Saca el cartel de un botón que ya no está en la pantalla (una barra que se rearmó). */
  function dropStaleTooltip() {
    if (tipTarget && !tipTarget.isConnected) hideTooltip();
  }

  function showTooltip(target, text) {
    const layer = document.querySelector(".map-scene__tip-layer");
    if (!layer || !target.isConnected || !text.label) return;
    const place = element("div", "map-scene__tip");
    const content = element("div", "tooltip-content");
    content.dataset.side = "top";
    content.dataset.state = "delayed-open";
    content.setAttribute("role", "tooltip");
    const body = element("div");
    const inner = element("div", "tooltip-inner");
    inner.append(element("span", "tooltip-label", text.label));
    if (text.shortcut) inner.append(element("kbd", "tooltip-kbd", text.shortcut));
    body.append(inner);
    if (text.subtitle) body.append(element("span", "tooltip-subtitle", text.subtitle));
    content.append(body);
    place.append(content);
    layer.append(place);
    // Centrado sobre el botón, sin salirse de la ventana.
    const box = target.getBoundingClientRect();
    const half = place.offsetWidth / 2;
    const x = Math.min(global.innerWidth - half - 8, Math.max(half + 8, box.left + box.width / 2));
    place.style.setProperty("--map-scene-tip-x", `${x}px`);
    place.style.setProperty("--map-scene-tip-y", `${box.top - TOOLTIP_GAP}px`);
    shownTip = place;
  }

  /** `text()` da lo que dice el cartel de `target`: `{ label, shortcut, subtitle }`. */
  function tooltip(target, text) {
    function schedule() {
      hideTooltip();
      tipTarget = target;
      tipTimer = setTimeout(() => showTooltip(target, text()), TOOLTIP_DELAY_MS);
    }
    target.addEventListener("pointerenter", schedule);
    target.addEventListener("focus", () => { if (target.matches(":focus-visible")) schedule(); });
    target.addEventListener("blur", () => { if (tipTarget === target) hideTooltip(); });
    target.addEventListener("keydown", (event) => { if (event.key === "Escape") hideTooltip(); });
    target.addEventListener("pointerleave", hideTooltip);
    target.addEventListener("pointerdown", hideTooltip);
  }

  /**
   * El botón de una barra (ToolButton): un ícono, y su nombre en el cartel. `className` es la de
   * un botón dentro de la barra de un modo (`atlas-tool-bar__choice`).
   */
  function toolButton({ icon: name, label, shortcut, subtitle, className, onClick }) {
    const root = element("div", "atlas-tool-button");
    // Atlas envuelve el botón: sus reglas lo buscan ahí, y el cartel sale también de un botón que no toma el puntero.
    const wrap = element("span", "map-scene__tool-wrap");
    const button = element("button", `btn btn--toolbar btn--icon${className ? ` ${className}` : ""}`);
    button.type = "button";
    button.append(icon(name), element("span", "sr-only", label));
    wrap.append(button);
    root.append(wrap);
    const text = { label, shortcut, subtitle };
    let shownIcon = name;
    tooltip(wrap, () => text);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") onClick();
    });
    return {
      node: root,
      button,
      /** `active`: es lo elegido; `pressed`: lo mismo, dicho a quien no ve (solo en una elección); `disabled`: no se puede ahora. */
      update({ active = false, pressed, disabled = false, subtitle: why }) {
        button.classList.toggle("is-active", active);
        button.classList.toggle("atlas-tool-button--disabled", disabled);
        if (pressed === undefined) button.removeAttribute("aria-pressed");
        else button.setAttribute("aria-pressed", String(pressed));
        if (disabled) button.setAttribute("aria-disabled", "true");
        else button.removeAttribute("aria-disabled");
        if (why !== undefined) text.subtitle = why;
      },
      /** Lo que muestra: una herramienta con modos muestra el modo en uso, como en Atlas. */
      setFace(nextIcon, nextLabel) {
        text.label = nextLabel;
        button.querySelector(".sr-only").textContent = nextLabel;
        if (nextIcon === shownIcon) return;
        shownIcon = nextIcon;
        button.firstElementChild.replaceWith(icon(nextIcon));
      },
    };
  }

  /**
   * Una elección entre varias, en segmentos (SegmentedControl). Cada opción es
   * `{ value, label, icon }`: con ícono, el nombre va en su cartel.
   */
  function segmented({ label, options, onChange }) {
    const root = element("div", "atlas-segmented");
    root.setAttribute("role", "radiogroup");
    root.setAttribute("aria-label", label);
    const buttons = options.map((option) => {
      const button = element("button", `btn btn--ghost atlas-segmented__option${option.icon ? " atlas-segmented__option--icon" : ""}`);
      button.type = "button";
      button.setAttribute("role", "radio");
      if (option.icon) {
        const holder = element("span", "atlas-segmented__icon");
        holder.setAttribute("aria-hidden", "true");
        holder.append(icon(option.icon));
        button.append(holder);
        button.setAttribute("aria-label", option.label);
        tooltip(button, () => ({ label: option.label }));
      } else button.append(option.label);
      button.addEventListener("click", () => onChange(option.value));
      root.append(button);
      return button;
    });
    return {
      node: root,
      update(value, disabled = false) {
        if (disabled) root.setAttribute("aria-disabled", "true");
        else root.removeAttribute("aria-disabled");
        buttons.forEach((button, index) => {
          const chosen = options[index].value === value;
          button.classList.toggle("atlas-active", chosen);
          button.setAttribute("aria-checked", String(chosen));
          button.disabled = disabled;
        });
      },
    };
  }

  ns.atlasControls = { element, icon, drawIcons, slider, select, toggle, tooltip, hideTooltip, dropStaleTooltip, toolButton, segmented };
})(window);
