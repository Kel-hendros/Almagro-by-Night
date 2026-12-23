// Un recorrido por acción. Al doblar una esquina, los radios parten del último giro necesario.
// La barra es privada. Otros jugadores solo reciben el aviso público de un PJ.
(function initTurnMovement(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const labels = { free: "Acción disponible", used: "Acción utilizada", over: "Velocidad superada" };
  const format = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
  const meters = n => format.format(n) + " m";
  function status(distance, range) {
    return distance > range.max + 1e-6 ? "over" : distance > range.free + 1e-6 ? "used" : "free";
  }

  function bind({ opening, panel, gm, notify, preview }) {
    const { view, scene } = opening;
    const canvas = panel.parentElement;
    function piece(kind, cls, parent) {
      const node = document.createElement(kind);
      node.className = cls;
      parent.append(node);
      return node;
    }
    const area = piece("div", "travel-area", canvas);
    area.setAttribute("aria-hidden", "true");
    const inner = piece("span", "travel-inner", area);
    const badge = piece("span", "travel-warning", canvas);
    const bar = piece("div", "travel-bar", canvas.querySelector("#map-scene-dock") || canvas);
    const icon = ns.atlasControls.icon("footprints");
    bar.append(icon);
    const counter = piece("span", "travel-count", bar);
    const state = piece("span", "travel-state", bar);
    const undo = piece("button", "btn-icon travel-undo", bar);
    undo.type = "button";
    undo.title = "Deshacer movimiento hasta el punto de partida";
    undo.setAttribute("aria-label", undo.title);
    undo.append(ns.atlasControls.icon("undo-2"));
    const track = piece("span", "travel-track", bar);
    piece("span", "travel-fill", track);
    global.ABNMapEngine?.drawAtlasIcons?.(bar);
    bar.hidden = area.hidden = badge.hidden = true;

    let current, picked, drag, stopArea, onScreen = false;
    const position = { x: 0, y: 0, diameter: 0, free: 0 };
    const stopFloor = view.trackFloorRange?.(() => !current || area.hidden ? null : {
      kind: "travel", tokenId: current.id, x: position.x, y: position.y,
      radius: position.diameter / 2, free: position.free,
    });
    const tokenOf = id => view.store.getState().tokens?.[id];
    const isSelected = id => gm() ? view.selectedTokens?.includes(id) : picked === id;
    const spent = c => (c.saved.meters || 0) + c.pending;
    const rpc = (c, op) => global.supabase.rpc("map_turn_travel", {
      p_token_id: c.id, p_turn: c.turn, p_op: op,
    });
    function accept(c, result) {
      if (current === c && result && result.revision >= c.saved.revision) c.saved = result;
    }
    async function refresh(c) {
      if (!c || !c.visible || c.exploring) return;
      const { data, error } = await rpc(c, "read");
      if (current !== c || error) return;
      accept(c, data);
      paint();
    }
    function paint() {
      const c = current;
      if (!c || !c.visible) {
        area.hidden = bar.hidden = badge.hidden = true;
        return;
      }
      const moving = drag?.action === c;
      const show = c.detail && !!c.range;
      const leg = moving && !c.forced ? drag.leg : null;
      const distance = spent(c) + (leg?.meters ?? 0);
      const level = show ? status(distance, c.range) : c.saved.notice;
      badge.hidden = c.exploring || !onScreen || !level || level === "free";
      if (!badge.hidden) {
        badge.dataset.level = level;
        badge.textContent = labels[level];
      }
      bar.classList.toggle("exploring", !!c.exploring && !gm());
      undo.hidden = !!c.exploring;
      bar.hidden = !show || c.closed || !(distance > 0 || moving && !c.forced || c.exploring && isSelected(c.id));
      if (!bar.hidden) {
        const max = c.range.max;
        bar.dataset.level = level;
        counter.textContent = format.format(distance) + " / " + meters(max);
        state.textContent = labels[level];
        bar.title = c.name + " · Con acción hasta " + meters(c.range.free);
        track.style.setProperty("--travel-percent", (max ? Math.min(distance / max, 1) * 100 : 100) + "%");
        undo.disabled = moving || c.busy > 0 || !c.saved.undo;
      }

      const token = tokenOf(c.id);
      const used = spent(c) + (leg?.before ?? 0);
      area.hidden = !show || c.closed || !token || !(moving || isSelected(c.id)) || used >= c.range.max;
      if (area.hidden) return;
      const center = leg?.origin ?? (moving ? drag.path[0] : token);
      position.x = center.x;
      position.y = center.y;
      const outer = c.range.max - used;
      const free = Math.max(0, c.range.free - used);
      position.diameter = outer * 2;
      position.free = free;
      inner.hidden = free === 0;
      area.style.setProperty("--travel-free", (free / outer * 100) + "%");
      area.dataset.distance = meters(outer);
      inner.dataset.distance = meters(free);
    }

    function render(data, row, actor, bounds) {
      const id = row?.token?.id;
      const trip = row?.explore;
      const turn = scene.scene.status === "in_game" && (trip?.key || data?.moveTurnId || data?.activeInstanceId);
      const pc = !!actor?.isPC;
      const own = !preview() && row?.canRead && (pc || actor?.isSummon);
      const detail = !!(gm() || own);
      // El jugador puede mover un PNJ delegado. Solo el Narrador lee su recorrido.
      const visible = pc || detail;
      const track = id && turn && (visible || row.canRead) && (gm() || !row.concealed);
      const key = track ? JSON.stringify([turn, id, visible, detail, gm(), trip?.step]) : null;
      if ((current?.key ?? null) !== key) {
        stopArea?.();
        stopArea = null;
        setPicked(null);
        drag = null;
        current = null;
        if (track) {
          const c = current = {
            key, turn, id, visible, detail, exploring: !!trip, forced: gm() && (pc || !!trip),
            saved: { meters: 0, revision: 0 }, pending: 0, busy: 0,
          };
          if (detail) stopArea = view.followArea(position, (x, y, diameter) => {
            area.style.left = x + "px";
            area.style.top = y + "px";
            area.style.width = diameter + "px";
          });
          void refresh(c);
        }
      }
      if (current) {
        current.name = actor.name;
        current.range = trip ? bounds : detail ? row.profile?.combatRange : null;
        if (trip) {
          current.saved = trip;
          current.closed = data.instances.find(i => i.id === trip.leader)?.explore?.done || trip.exhausted;
        }
      }
      paint();
    }

    function move(id, x, y, limit = false) {
      const c = current;
      if (!c || c.id !== id || (c.exploring && !limit)) return;
      if (!drag) {
        const token = tokenOf(id);
        drag = { action: c, size: token.size, path: [{ x: token.x, y: token.y }] };
      }
      drag.leg = view.travelLeg(drag.path, { x, y }, drag.size,
        limit ? Math.max(0, c.range.max - spent(c)) : undefined, id);
      paint();
      return drag.leg;
    }

    function drop(id, x, y) {
      const c = current;
      if (c?.id !== id || c.exploring || drag?.action !== c) return false;
      const distance = c.forced ? 0 : view.travelLeg(drag.path, { x, y }, undefined, undefined, id).meters;
      drag = null;
      c.pending += distance;
      c.busy++;
      paint();
      // Un segundo arrastre puede empezar antes de confirmarse el primero.
      const total = spent(c);
      const notice = c.range && status(total, c.range);
      // La escena necesita conocer el destino ya, aunque todavía esté guardando el anterior.
      scene.dropToken(id, x, y, {
        p_turn: c.turn, p_meters: distance, p_notice: notice && notice !== "free" ? notice : null,
      }).then(saved => accept(c, saved)).catch(() => notify("No se pudo guardar el recorrido.", true)).finally(() => {
        c.pending = Math.max(0, c.pending - distance);
        c.busy--;
        paint();
      });
      return true;
    }

    undo.onclick = async () => {
      const c = current;
      if (!c?.detail || !c.saved.undo || drag || c.busy) return;
      c.busy++;
      paint();
      try {
        const { data, error } = await rpc(c, "reset");
        if (error) throw error;
        accept(c, data);
      } catch {
        notify("No se pudo deshacer el movimiento. Revisá el turno.", true);
      } finally {
        c.busy--;
        paint();
      }
    };
    function setPicked(id) {
      picked = id;
      view.setTokenCue?.("picked", id);
    }
    const deselect = event => {
      if (event.button === 0 && event.target.tagName === "CANVAS") { setPicked(null); paint(); }
    };
    const focus = () => refresh(current);
    canvas.addEventListener("pointerdown", deselect, true);
    global.addEventListener("focus", focus);

    return {
      render, drag: move, drop, selection: paint,
      limit: (id, point) => move(id, point.x, point.y, true),
      release(id) {
        if (!drag || drag.action.id !== id) return null;
        const distance = drag.leg.meters;
        drag = null;
        paint();
        return distance;
      },
      place(x, y, radius) {
        onScreen = !!radius;
        badge.style.left = x + "px";
        badge.style.top = (y + radius + 9) + "px";
        paint();
      },
      pick(id) { setPicked(id); paint(); },
      cancel(id) { if (drag?.action.id === id) { drag = null; paint(); } },
      saved(id) { if (current?.id === id && !current.busy) void refresh(current); },
      ruler(id) {
        const c = current;
        if (c?.id !== id || !drag) return null;
        if (!c.range || c.forced) return { label: meters(drag.leg.meters), color: "#dddddd" };
        const total = spent(c) + drag.leg.meters;
        const level = status(total, c.range);
        return { label: meters(total), color: { free: "#65c897", used: "#f39b4a", over: "beyond" }[level] };
      },
      stop() {
        setPicked(null);
        current = null;
        stopArea?.();
        stopFloor?.();
        global.removeEventListener("focus", focus);
        canvas.removeEventListener("pointerdown", deselect, true);
        area.remove();
        badge.remove();
        bar.remove();
      },
    };
  }
  ns.turnMovement = { bind, status };
})(window);
