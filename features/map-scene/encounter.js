// Controles del encuentro sobre el mapa. El estado de combate vive en encounters.data.
(function initMapEncounter(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const el = (id) => document.getElementById(id);

  function bindTitle(encounterId, narrator, name, notify) {
    const title = el("map-scene-title");
    const edit = el("map-scene-edit");
    const form = el("map-scene-rename");
    const input = el("map-scene-name");
    const cancel = el("map-scene-cancel");
    const save = el("map-scene-save");
    const editable = Boolean(encounterId && narrator);
    title.textContent = name;
    edit.disabled = !editable;
    edit.title = editable ? "Editar nombre del encuentro" : name;
    let disposed = false;

    function finish() {
      form.hidden = true;
      edit.hidden = false;
      edit.focus();
    }
    edit.onclick = () => {
      if (!editable) return;
      input.value = title.textContent;
      edit.hidden = true;
      form.hidden = false;
      input.setCustomValidity("");
      input.focus();
      input.select();
    };
    cancel.onclick = finish;
    form.onkeydown = (event) => {
      event.stopPropagation();
      if (event.key === "Escape" && !save.disabled) finish();
    };
    input.oninput = () => input.setCustomValidity("");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (!editable || save.disabled) return;
      const next = input.value.trim();
      if (!next) {
        input.setCustomValidity("Ingresá un nombre para el encuentro.");
        input.reportValidity();
        return;
      }
      if (next === title.textContent) return finish();
      input.disabled = cancel.disabled = save.disabled = true;
      try {
        const { data, error } = await global.ABNShared.mapEncounters.rename(encounterId, next);
        if (disposed) return;
        if (error) throw error;
        title.textContent = data;
        finish();
      } catch (error) {
        if (!disposed) notify("No se pudo guardar el nombre. Volvé a intentarlo.", true);
      } finally {
        input.disabled = cancel.disabled = save.disabled = false;
      }
    };
    return () => {
      disposed = true;
      edit.disabled = true;
      form.hidden = true;
      edit.hidden = false;
      title.textContent = "";
    };
  }

  function bindTurns(opening, narrator) {
    const panel = el("map-turns");
    const list = el("map-turns-list");
    const round = el("map-turns-round");
    const empty = el("map-turns-empty");
    let started = false;
    panel.hidden = false;
    panel.open = false;
    let preview = false;
    let latest = {};
    function render({ data, error }) {
      const all = Array.isArray(data?.instances) ? data.instances : [];
      const hidden = new Set(all.filter((item) => item.visible === false).map((item) => item.id));
      const rows = [];
      for (const item of [...all].sort((a, b) => (b.initiative || 0) - (a.initiative || 0))) {
        const concealed = hidden.has(item.id) || hidden.has(item.extraActionSourceInstanceId);
        if (concealed && (!narrator || preview)) continue;
        const row = document.createElement("li");
        const score = document.createElement("span");
        const name = document.createElement("span");
        score.textContent = String(Math.trunc(Number(item.initiative) || 0));
        name.textContent = item.name || "Sin nombre";
        row.append(score, name);
        if (concealed) {
          const badge = document.createElement("small");
          badge.textContent = "Oculto";
          row.append(badge);
        }
        if (item.id === data.activeInstanceId) row.setAttribute("aria-current", "step");
        rows.push(row);
      }
      list.replaceChildren(...rows);
      empty.hidden = rows.length > 0;
      empty.textContent = error ? "No se pudo leer la iniciativa." : "Todavía no hay participantes.";
      round.textContent = rows.length ? "Ronda " + (data.round || 1) : "";
      // Abrir al empezar el combate, respetando que el usuario lo pliegue después.
      const active = Boolean(list.querySelector("[aria-current]"));
      if (active && !started) panel.open = true;
      if (active) started = true;
      if (!rows.length) started = false;
    }
    opening.turnsPreview = (enabled) => {
      preview = enabled;
      render(latest);
    };
    const stop = global.ABNShared.mapEncounters.watchTurns(opening.encounterId, (data, error) => {
      latest = { data, error };
      render(latest);
    });
    return () => {
      stop();
      panel.hidden = true;
      list.replaceChildren();
      round.textContent = "";
    };
  }

  ns.bindEncounter = (opening, notify) => {
    const narrator = opening.scene.role === "narrator";
    const stopTitle = bindTitle(opening.encounterId, narrator, opening.scene.scene.name, notify);
    const stopTurns = opening.encounterId ? bindTurns(opening, narrator) : null;
    return () => {
      stopTitle();
      stopTurns?.();
    };
  };
})(window);
