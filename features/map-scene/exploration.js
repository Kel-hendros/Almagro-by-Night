// La ronda pertenece al encuentro. El check pertenece al líder y los metros a cada token.
(function initExploration(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  function bind({ opening, panel, gm, preview, movement, notify, apply }) {
    const { view, scene } = opening;
    const footer = document.createElement("div");
    footer.className = "explore-footer";
    footer.hidden = true;
    const progress = document.createElement("span");
    const finish = document.createElement("button");
    finish.type = "button";
    finish.className = "btn btn--primary btn--sm";
    const extra = document.createElement("button");
    extra.type = "button";
    extra.className = "btn btn--secondary btn--sm";
    footer.append(progress, extra, finish);
    (panel.parentElement.querySelector("#map-scene-dock") || panel.parentElement).append(footer);
    let data, selected, active, saving = false, disposed = false;
    let actors = new Map(), members = new Map();
    const ranges = new Map();
    const leader = row => members.get(row?.explore?.leader);
    const closed = row => !!leader(row)?.explore.done;
    const range = row => row?.profile?.combatRange || ranges.get(row?.token?.id);
    const paused = () => data?.explorePaused || opening.discovery?.pendingPause();
    const owned = row => row?.canRead && !preview();
    function choose(id) {
      if (!data?.exploreId) return;
      const preferred = actors.get(id);
      if (owned(preferred)) selected = id;
      active = actors.get(selected);
      if (!owned(active)) {
        active = gm() ? null : [...actors.values()].find(row => owned(row) && row.explore.leader === row.id);
        selected = active?.token?.id;
      }
      const group = leader(active);
      movement.render(data, paused() ? null : active, active, range(active));
      footer.hidden = !group || gm() || preview() || !!paused();
      if (footer.hidden) return;
      const waiting = closed(active);
      const ready = [...members.values()].filter(r => r.explore.leader === r.id && !r.explore.done).length;
      const remaining = data.instances.filter(r => r.extraActionSourceInstanceId === active.id &&
        r.extraActionType === "celeridad").length - active.explore.step;
      const exhausted = active.explore.exhausted;
      progress.textContent = waiting ? "Esperando · " + ready + (ready === 1 ? " grupo" : " grupos")
        : exhausted && active === group ? "Podés mover seguidores"
        : exhausted ? "Sin movimiento · " + active.name
        : active.name + (active.explore.step ? " · ⚡ " + active.explore.step : " · Ronda " + active.explore.round);
      extra.hidden = waiting || exhausted || remaining <= 0;
      extra.disabled = saving;
      extra.textContent = "⚡ Siguiente (" + remaining + ")";
      extra.title = "Usar la siguiente acción de Celeridad";
      extra.onclick = () => send(active, "next");
      finish.textContent = waiting ? "✓ Listo" : "Terminar turno";
      finish.title = waiting ? "Tu grupo terminó esta ronda" : "Terminar para " + group.name + " y sus seguidores";
      finish.disabled = saving || waiting;
      finish.onclick = () => send(group, "finish");
    }
    function refresh() {
      if (disposed) return;
      choose(selected);
      view.refreshPermissions?.();
    }
    function render(snapshot, rows) {
      if (snapshot?.exploreId !== data?.exploreId) ranges.clear();
      const wasExploring = !!data?.exploreId;
      view.setConfirmedSight?.(!snapshot || !!snapshot.exploreId);
      data = snapshot;
      if (!data?.exploreId) {
        actors.clear();
        members.clear();
        ranges.clear();
        footer.hidden = true;
        active = selected = null;
        if (wasExploring) view.refreshPermissions?.();
        return;
      }
      members = new Map(rows.filter(r => r.explore && r.token).map(r => [r.id, r]));
      actors = new Map([...members.values()].map(r => [r.token.id, r]));
      for (const [id, row] of actors) {
        if (!owned(row) || row.profile?.combatRange || ranges.has(id)) continue;
        // Una ficha delegada necesita solo el alcance, sin cargar sus datos privados.
        ranges.set(id, null);
        const turn = data.exploreId;
        global.supabase.rpc("map_explore", { p_token_id: id, p_turn: turn, p_op: "range" })
          .then(({ data: bounds, error }) => {
            if (disposed || turn !== data?.exploreId) return;
            if (!error) ranges.set(id, bounds);
            else ranges.delete(id);
            refresh();
          });
      }
      refresh();
    }
    async function send(row, op, drop) {
      if (saving || !row || disposed || !data?.exploreId || paused()) return;
      const before = data;
      const trip = row.explore;
      const args = { p_turn: trip.key, p_step: trip.step, p_spent: trip.meters };
      saving = true;
      refresh();
      try {
        let result;
        if (drop) {
          result = await scene.dropToken(row.token.id, drop.x, drop.y, { ...args, p_meters: drop.meters });
        } else {
          const response = await global.supabase.rpc("map_explore", { ...args, p_token_id: row.token.id, p_op: op });
          if (response.error) throw response.error;
          result = response.data;
        }
        if (!disposed && result && data === before) apply(result);
      } catch {
        if (!disposed && !paused()) notify("Cambió la ronda. Revisá el turno de tu grupo.", true);
      } finally {
        saving = false;
        refresh();
      }
    }
    return {
      render,
      canMove(token) {
        if (scene.role === "narrator") return true;
        if (paused() || (data?.combatReady && !data.activeInstanceId)) return false;
        if (!data?.exploreId) return true;
        const row = actors.get(token.id);
        return !!owned(row) && !saving && !closed(row) && !row.explore.exhausted && range(row)?.max > row.explore.meters;
      },
      canAct(id) {
        if (scene.role === "narrator" || !data?.exploreId) return true;
        const row = actors.get(id);
        return !paused() && !!owned(row) && !saving && !closed(row) && !row.explore.used && !row.explore.exhausted;
      },
      pick(id) { if (!gm()) choose(id); },
      selection() { if (gm() && data?.exploreId) { selected = null; choose(view.selectedTokens?.[0]); } },
      limit(id, point) {
        if (!data?.exploreId || gm()) return;
        if (active?.token.id !== id) choose(id);
        if (active?.token.id === id) return movement.limit(id, point);
      },
      drop(id, x, y) {
        if (!data?.exploreId || scene.role === "narrator") return false;
        const row = actors.get(id);
        const meters = movement.release(id);
        if (row && meters != null) void send(row, "move", { x, y, meters });
        return true;
      },
      check(row) {
        if (!row.explore || row.explore.leader !== row.id) return null;
        const done = row.explore.done;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn-icon explore-check";
        button.setAttribute("aria-pressed", String(done));
        button.title = (done ? "Turno terminado" : "Terminar turno") + " · " + row.name;
        if (gm() && done) button.title = "Reabrir turno de " + row.name;
        button.setAttribute("aria-label", button.title);
        button.disabled = !!paused() || (!gm() && (!owned(row) || done));
        button.append(ns.atlasControls.icon(done ? "circle-check" : "circle"));
        button.onclick = () => send(row, done ? "reopen" : "finish");
        return button;
      },
      stop() { disposed = true; view.setConfirmedSight?.(false); footer.remove(); },
    };
  }
  ns.exploration = { bind };
})(window);
