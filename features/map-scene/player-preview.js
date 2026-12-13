// La previsualización usa la misma propiedad de fichas y seguidores que el jugador.
// El mapa del narrador sigue siendo suyo: ninguna posición ni memoria se escribe al mirar.
(function initPlayerPreview(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  ns.bindPlayerPreview = function (opening, exit, notify) {
    const { scene, view } = opening;
    const bar = document.getElementById("map-preview");
    const select = document.getElementById("map-preview-player");
    const close = document.getElementById("map-preview-close");
    let active = false, selected = "", lastOptions, request = 0;
    let sheets = new Set(), followers = new Set();
    let roster = [];
    const tokens = () => view.store.getState().tokens;
    const owns = id => sheets.has(id);
    const controls = token => active && !!token && !token.hidden &&
      (!selected || owns(token.characterSheetId) || followers.has(token.id));

    async function read() {
      if (!active || !selected) return;
      const pending = ++request;
      bar.setAttribute("aria-busy", "true");
      try {
        const { data, error } = await global.supabase.rpc("preview_map_player", {
          p_scene_id: scene.scene.id, p_sheet_id: selected,
        });
        if (!active || pending !== request) return;
        if (error || !data?.sheets?.includes(selected)) throw error || new Error();
        sheets = new Set(data.sheets);
        view.setPreviewMemory(data.mask);
        opening.updateTurns?.();
        view.refreshPermissions();
      } catch {
        if (active && pending === request) notify("No se pudo cargar la memoria de este jugador.", true);
      } finally {
        if (pending === request) bar.removeAttribute("aria-busy");
      }
    }

    function choose(id) {
      request++;
      selected = id;
      select.value = id;
      sheets = new Set(id ? [id] : []);
      bar.removeAttribute("aria-busy");
      view.setPreviewMemory(null);
      void read();
    }

    function sync(instances, preferred) {
      roster = instances;
      if (!active) return;
      const list = new Map();
      for (const token of Object.values(tokens())) {
        if (token.characterSheetId && !token.hidden) list.set(token.characterSheetId, token.name || "Sin nombre");
      }
      const signature = JSON.stringify([...list]);
      if (signature !== lastOptions) {
        lastOptions = signature;
        select.disabled = !list.size;
        select.replaceChildren(...(list.size ? [...list] : [["", "Vista general"]])
          .map(([id, name]) => new Option(name, id)));
        const wanted = preferred || selected;
        const next = list.has(wanted) ? wanted : list.keys().next().value || "";
        if (preferred !== undefined || next !== selected) choose(next);
        select.value = next;
      }
      const ids = global.ABNShared.mapEncounters.controlledFollowers(roster, owns);
      followers = new Set(roster.filter(row => ids.has(row.id)).map(row => row.mapTokenId));
    }

    select.onchange = () => {
      choose(select.value);
      opening.updateTurns?.();
      view.refreshPermissions();
      select.blur();
    };
    close.onclick = exit;
    return {
      controls, sync, refresh: read,
      set(on) {
        active = on;
        bar.hidden = !on;
        if (on) {
          const picked = view.selectedTokens?.map(id => tokens()[id]).find(t => t?.characterSheetId && !t.hidden);
          lastOptions = null;
          sync(roster, picked?.characterSheetId || selected);
        } else {
          request++;
          bar.removeAttribute("aria-busy");
          view.setPreviewMemory(null);
        }
      },
      stop() {
        active = false;
        request++;
        bar.hidden = true;
        bar.removeAttribute("aria-busy");
        select.onchange = close.onclick = null;
      },
    };
  };
})(window);
