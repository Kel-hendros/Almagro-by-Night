// El diálogo "Editar token": el nombre del token y su placa, cómo ve y la luz que lleva.
//
// Qué secciones y renglones hay, qué dice cada uno y qué se guarda lo dice el motor (`TokenDialog`,
// que lo arma con la lógica de Atlas VTT). Acá se dibuja con el marcado y las clases del de Atlas
// (pixi/token-renderer/EditTokenModal.tsx, EditTokenSections.tsx, TokenLightingFields.tsx,
// NumberOverrideField.tsx), así se ve con sus hojas de estilo. Los renglones de la luz que lleva
// son los del panel de una luz (light-panel.js).
//
// Nada cambia en el mapa hasta Guardar: con cada cosa que se toca, el motor da un diálogo nuevo y
// acá se pone al día lo dibujado.
(function initMapSceneTokenDialog(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  /** La variable de Atlas (`useAnchoredTop`): a qué altura quedó el diálogo al abrirse. */
  const ANCHORED_TOP = "--atlas-anchored-top";

  /** El diálogo que se muestra, y cómo poner al día cada uno de sus renglones. */
  let drawn = null;
  let ids = 0;

  const root = () => document.getElementById("map-scene-token-dialog");
  const controls = () => ns.atlasControls;
  const element = (...args) => controls().element(...args);
  const nextId = () => `map-scene-token-${++ids}`;
  const rows = (dialog) => dialog.columns.flatMap((column) => column.flatMap((section) => section.rows));
  /** El renglón `id` como está ahora. */
  const rowOf = (id) => drawn && rows(drawn.dialog).find((row) => row.id === id);

  /** Un interruptor al final del renglón que lo nombra (`SwitchRow` de Atlas). */
  function switchRow(row) {
    const node = element("div", "atlas-edit-token__switch-row");
    const text = element("div", "atlas-edit-token__field");
    const label = element("span", "atlas-edit-token__label");
    label.id = nextId();
    text.append(label);
    const toggle = controls().toggle({ labelledBy: label.id, onChange: (value) => rowOf(row.id)?.set(value) });
    if (row.hint) {
      const hint = element("span", "atlas-edit-token__hint", row.hint);
      hint.id = nextId();
      toggle.node.setAttribute("aria-describedby", hint.id);
      text.append(hint);
    }
    node.append(text, toggle.node);
    return {
      node,
      update(next) {
        label.textContent = next.label;
        toggle.update(next.value);
      },
    };
  }

  function nameRow(row) {
    const node = element("div", "atlas-edit-token__field");
    const label = element("label", "atlas-edit-token__label");
    const input = element("input", "atlas-input");
    input.type = "text";
    input.autocomplete = "off";
    input.id = nextId();
    input.dataset.autofocus = "true";
    label.htmlFor = input.id;
    input.addEventListener("input", () => rowOf(row.id)?.typed(input.value));
    node.append(label, input);
    return {
      node,
      update(next) {
        label.textContent = next.label;
        input.placeholder = next.placeholder;
        if (input.value !== next.value) input.value = next.value;
      },
    };
  }

  /** Un número que vacío vale lo que dice su texto de fondo; un botón lo vacía (`NumberOverrideField` de Atlas). */
  function numberField(read) {
    const node = element("div", "atlas-edit-token__field");
    const label = element("label", "atlas-edit-token__label");
    const line = element("div", "atlas-edit-token__input-row");
    const input = element("input", "atlas-input");
    input.type = "number";
    input.step = "any";
    input.id = nextId();
    label.htmlFor = input.id;
    const clear = element("button", "btn btn--ghost btn--icon atlas-edit-token__clear-btn");
    clear.type = "button";
    clear.append(controls().icon("x"));
    controls().tooltip(clear, () => ({ label: read()?.resetLabel ?? "" }));
    const hint = element("span", "atlas-edit-token__hint");
    input.addEventListener("input", () => read()?.typed(input.value));
    clear.addEventListener("click", () => {
      read()?.typed("");
      input.focus();
    });
    line.append(input, clear);
    node.append(label, line, hint);
    return {
      node,
      update(next) {
        label.textContent = next.label;
        input.placeholder = next.placeholder;
        input.min = String(next.min);
        if (next.max === undefined) input.removeAttribute("max");
        else input.max = String(next.max);
        if (input.value !== next.text) input.value = next.text;
        clear.setAttribute("aria-label", next.resetLabel);
        clear.classList.toggle("hidden", next.text === "");
        hint.textContent = next.hint ?? "";
        hint.classList.toggle("hidden", !next.hint);
      },
    };
  }

  function numbersRow(row) {
    const node = element("div", "atlas-edit-token__fields");
    const fields = row.fields.map((_, index) => numberField(() => rowOf(row.id)?.fields[index]));
    node.append(...fields.map((field) => field.node));
    return {
      node,
      update(next) {
        next.fields.forEach((field, index) => fields[index].update(field));
      },
    };
  }

  /** La luz que lleva: los renglones del panel de una luz. Acá no hay deshacer, así que un arrastre no se rodea con nada. */
  function lightRow(row) {
    const node = element("div", "atlas-edit-token__light");
    const fieldOf = (id) => rowOf(row.id)?.fields.find((field) => field.id === id);
    const nothing = () => {};
    const builders = ns.lightPanel.makeBuilders(fieldOf, nothing, nothing);
    let built = null;
    let shape = "";
    return {
      node,
      update(next) {
        const wanted = ns.lightPanel.fieldsShape(next.fields);
        if (!built || shape !== wanted) {
          built = ns.lightPanel.layout(next.fields, builders);
          shape = wanted;
          node.replaceChildren(...built.nodes);
        }
        next.fields.forEach((field, index) => built.fields[index].update(field));
      },
    };
  }

  const builders = { name: nameRow, switch: switchRow, numbers: numbersRow, light: lightRow };

  function sectionNode(section, drawnRows) {
    const node = element("section", "atlas-edit-token__section");
    const heading = element("h4", "atlas-edit-token__section-label", section.title);
    heading.id = nextId();
    node.setAttribute("aria-labelledby", heading.id);
    node.append(heading);
    for (const row of section.rows) {
      const made = builders[row.type](row);
      drawnRows.push(made);
      node.append(made.node);
    }
    return node;
  }

  /** De qué está hecho el diálogo: mientras no cambie, se pone al día sin armarlo de nuevo. */
  const shapeOf = (dialog) => [dialog.tokenId, dialog.portrait?.url, ...dialog.columns.map((column) => column.map((section) => `${section.id}(${section.rows.map((row) => `${row.id}:${row.type}`).join(",")})`).join("+"))].join("/");

  function build(dialog, host, source, preview) {
    const drawnRows = [];
    const modal = element("div", "atlas-modal atlas-edit-token-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", dialog.title);

    const header = element("div", "atlas-modal-header");
    const close = element("button", "btn btn--ghost btn--icon atlas-close-btn");
    close.type = "button";
    close.setAttribute("aria-label", dialog.closeLabel);
    close.append(controls().icon("x"));
    controls().tooltip(close, () => ({ label: drawn?.dialog.closeLabel ?? "" }));
    close.addEventListener("click", () => drawn?.dialog.close());
    header.append(element("h3", "", dialog.title), close);

    const body = element("div", "atlas-modal-body atlas-edit-token__body");
    for (const column of dialog.columns) {
      const node = element("div", "atlas-edit-token__column");
      node.append(...column.map((section) => sectionNode(section, drawnRows)));
      body.append(node);
    }

    const portraits = dialog.portrait && ns.tokenPortraits(dialog.tokenId, dialog.portrait.url, source, preview);
    if (portraits) body.lastElementChild.prepend(portraits.node);

    const footer = element("div", "atlas-modal-footer");
    const cancel = element("button", "btn btn--outline btn--sm", dialog.cancelLabel);
    cancel.type = "button";
    cancel.addEventListener("click", () => drawn?.dialog.close());
    const save = element("button", "btn btn--default btn--sm", dialog.saveLabel);
    save.type = "button";
    save.addEventListener("click", () => drawn?.dialog.save());
    footer.append(cancel, save);

    modal.append(header, body, footer);
    host.replaceChildren(modal);
    return { rows: drawnRows, modal, portraits, shape: shapeOf(dialog) };
  }

  /**
   * El diálogo se abre centrado y después conserva esa altura (`useAnchoredTop` de Atlas): prender
   * o apagar una sección lo alarga o lo acorta hacia abajo, sin mover lo que está arriba.
   */
  function anchor(host, modal) {
    modal.style.removeProperty(ANCHORED_TOP);
    const padding = parseFloat(getComputedStyle(host).paddingTop) || 0;
    const top = modal.getBoundingClientRect().top - host.getBoundingClientRect().top - padding;
    modal.style.setProperty(ANCHORED_TOP, `${Math.max(0, top)}px`);
  }

  /** Quién tiene el foco, para devolvérselo si el diálogo se arma de nuevo: su renglón y qué control es dentro de él. */
  function focusMark(modal) {
    const active = document.activeElement;
    if (!active || !modal.contains(active)) return null;
    const focusable = [...modal.querySelectorAll("input, button, [tabindex]")];
    return focusable.indexOf(active);
  }

  /** Muestra el diálogo, o lo saca con `null`. */
  function show(dialog, source, preview) {
    const host = root();
    if (!host) return;
    if (!dialog) {
      drawn?.portraits?.destroy();
      drawn = null;
      host.classList.add("hidden");
      host.replaceChildren();
      return;
    }
    const opening = !drawn || drawn.dialog.tokenId !== dialog.tokenId;
    const same = !opening && drawn.shape === shapeOf(dialog);
    const mark = same || opening ? null : focusMark(drawn.modal);
    const top = opening ? null : drawn.modal.style.getPropertyValue(ANCHORED_TOP);
    if (!same) drawn?.portraits?.destroy();
    const built = same ? drawn : build(dialog, host, source, preview);
    drawn = { dialog, rows: built.rows, modal: built.modal, shape: built.shape, portraits: built.portraits };
    drawn.portraits?.update(dialog.portrait);
    rows(dialog).forEach((row, index) => drawn.rows[index].update(row));
    host.classList.remove("hidden");
    controls().drawIcons();
    if (opening) {
      anchor(host, drawn.modal);
      // El nombre toma el foco, elegido entero, como en Atlas.
      const name = drawn.modal.querySelector("[data-autofocus]");
      name?.focus({ preventScroll: true });
      name?.select();
    } else if (!same) {
      if (top) drawn.modal.style.setProperty(ANCHORED_TOP, top);
      // Lo que se prendió o apagó sigue con el foco: está antes de lo que apareció o se fue.
      if (mark !== null && mark >= 0) [...drawn.modal.querySelectorAll("input, button, [tabindex]")][mark]?.focus({ preventScroll: true });
    }
  }

  /** Escape lo cierra; Enter guarda, salvo en un botón o en el selector de color (`takesEnter` de Atlas). Ninguna tecla llega al mapa. */
  function onKeyDown(event) {
    if (!drawn) return;
    event.stopPropagation();
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      drawn.dialog.close();
    } else if (event.key === "Enter" && !event.target.closest?.('button, input[type="color"], [role="switch"], [role="combobox"], [role="listbox"]')) {
      event.preventDefault();
      drawn.dialog.save();
    }
  }

  /** Un clic en el fondo lo cierra, como en Atlas. */
  function onClick(event) {
    if (drawn && event.target === root()) drawn.dialog.close();
  }

  function onResize() {
    const host = root();
    if (drawn && host) anchor(host, drawn.modal);
  }

  /** Engancha el diálogo de la pantalla que se acaba de cargar. */
  function init() {
    drawn?.portraits?.destroy();
    drawn = null;
    const host = root();
    if (!host) return;
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("click", onClick);
    global.removeEventListener("resize", onResize);
    global.addEventListener("resize", onResize);
  }

  ns.tokenDialog = { init, show, isOpen: () => !!drawn };
})(window);
