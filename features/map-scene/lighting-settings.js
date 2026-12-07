// La pantalla "Ajustes de iluminación": cómo trata la escena la visión y la memoria de lo explorado,
// y cómo se ve lo que los jugadores recuerdan y lo que ven en la oscuridad.
//
// Qué renglones hay, qué dice cada uno y qué se guarda lo dice el motor (`LightingSettings`, que lo
// arma con la lógica de `LightingSettingsPanel` de Atlas VTT, la página Iluminación de su paleta de
// comandos). Acá se dibuja como una ventana de Atlas, con los renglones del panel de una luz
// (light-panel.js). Cada control escribe enseguida: no hay Guardar.
(function initMapSceneLightingSettings(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});

  /** La pantalla que se muestra, y cómo poner al día cada uno de sus renglones. */
  let drawn = null;

  const root = () => document.getElementById("map-scene-lighting-settings");
  const controls = () => ns.atlasControls;
  const element = (...args) => controls().element(...args);
  const fields = (settings) => settings.columns.flat();
  const fieldOf = (id) => drawn && fields(drawn.settings).find((field) => field.id === id);

  function build(settings, host) {
    const modal = element("div", "atlas-modal atlas-edit-token-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", settings.title);
    modal.tabIndex = -1;

    const header = element("div", "atlas-modal-header");
    const close = element("button", "btn btn--ghost btn--icon atlas-close-btn");
    close.type = "button";
    close.setAttribute("aria-label", settings.closeLabel);
    close.append(controls().icon("x"));
    controls().tooltip(close, () => ({ label: drawn?.settings.closeLabel ?? "" }));
    close.addEventListener("click", () => drawn?.settings.close());
    header.append(element("h3", "", settings.title), close);

    const nothing = () => {};
    const builders = ns.lightPanel.makeBuilders(fieldOf, nothing, nothing);
    const body = element("div", "atlas-modal-body atlas-edit-token__body");
    const built = [];
    for (const column of settings.columns) {
      const node = element("div", "atlas-edit-token__column map-scene__settings-column");
      for (const field of column) {
        const made = builders[field.type](field);
        built.push(made);
        node.append(made.node);
      }
      body.append(node);
    }
    modal.append(header, body);
    host.replaceChildren(modal);
    return { built, modal };
  }

  /** Muestra la pantalla, o la saca con `null`. Con la que ya está, pone al día sus renglones. */
  function show(settings) {
    const host = root();
    if (!host) return;
    if (!settings) {
      drawn = null;
      host.classList.add("hidden");
      host.replaceChildren();
      return;
    }
    const opening = !drawn;
    const made = drawn ?? build(settings, host);
    drawn = { settings, built: made.built, modal: made.modal };
    fields(settings).forEach((field, index) => drawn.built[index].update(field));
    host.classList.remove("hidden");
    controls().drawIcons();
    if (opening) drawn.modal.focus({ preventScroll: true });
  }

  /** Escape la cierra. Ninguna tecla llega al mapa. */
  function onKeyDown(event) {
    if (!drawn) return;
    event.stopPropagation();
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    drawn.settings.close();
  }

  /** Un clic en el fondo la cierra, como en Atlas. */
  function onClick(event) {
    if (drawn && event.target === root()) drawn.settings.close();
  }

  /** Engancha la pantalla que se acaba de cargar. */
  function init() {
    drawn = null;
    const host = root();
    if (!host) return;
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("click", onClick);
  }

  ns.lightingSettings = { init, show, isOpen: () => !!drawn };
})(window);
