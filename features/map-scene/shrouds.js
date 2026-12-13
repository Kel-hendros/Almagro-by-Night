// El Manto vive con su invocador en el encuentro, pero su centro está en el mapa.
(function initShrouds(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const samePoint = (a, b) => a.x === b.x && a.y === b.y;

  ns.bindShrouds = function ({ opening, panel, notify, gm, preview, roster, activeId }) {
    const { view, scene } = opening;
    const markers = new Map();
    let lights = [];
    function paint() {
      view.setShrouds(lights.map(l => ({
        id: l.id, x: l.x, y: l.y, diameter: l.diameter, casterId: l.casterId, exempt: l.exempt,
      })));
    }

    function marker(light) {
      const ring = document.createElement("div");
      ring.className = "map-shroud";
      const grip = document.createElement("button");
      grip.type = "button";
      grip.className = "btn-icon map-shroud__grip";
      grip.append(ns.atlasControls.icon("moon"));
      ring.append(grip);
      panel.before(ring);
      ns.atlasControls.drawIcons();
      const unfollow = view.followLight(light, (x, y, diameter) => {
        ring.style.transform = "translate(" + x + "px," + y + "px) translate(-50%, -50%)";
        ring.style.width = diameter + "px";
      });
      let drag, saving = false, disposed = false;
      const label = () => "Manto de la Noche · " + light.name;
      ns.atlasControls.tooltip(grip, () => ({ label: label(),
        subtitle: "Ø " + light.diameter + " m · " + (light.movable ? "Arrastrar para mover" : "Fuera de turno") }));

      function endDrag() {
        const held = drag;
        drag = null;
        grip.classList.remove("is-dragging");
        if (held && grip.hasPointerCapture(held.pointer)) grip.releasePointerCapture(held.pointer);
      }
      function cancel() {
        if (!drag) return;
        endDrag();
        Object.assign(light, light.saved);
        paint();
      }
      grip.onpointerdown = event => {
        if (event.button !== 0 || drag || saving || !light.movable) return;
        event.preventDefault();
        grip.setPointerCapture(event.pointerId);
        const rect = ring.getBoundingClientRect();
        drag = { pointer: event.pointerId, dx: rect.left + rect.width / 2 - event.clientX,
          dy: rect.top + rect.height / 2 - event.clientY };
        grip.classList.add("is-dragging");
      };
      grip.onpointermove = event => {
        if (drag?.pointer !== event.pointerId) return;
        Object.assign(light, view.lightPosition(event.clientX + drag.dx, event.clientY + drag.dy));
        paint();
      };
      grip.onpointercancel = grip.onlostpointercapture = cancel;
      grip.onpointerup = async event => {
        if (drag?.pointer !== event.pointerId) return;
        endDrag();
        if (!light.movable || samePoint(light, light.saved)) return;
        const destination = { x: light.x, y: light.y };
        const before = light.saved;
        saving = true;
        try {
          const { error } = await global.supabase.rpc("move_map_shroud", {
            p_encounter_id: opening.encounterId, p_light_id: light.id,
            p_x: destination.x, p_y: destination.y,
          });
          if (error) throw error;
          if (samePoint(light.saved, before)) light.saved = destination;
        } catch (error) {
          if (!disposed) notify(error.code === "42501" ? "Revisá el turno del invocador." : "No se pudo mover el Manto.", true);
        } finally {
          saving = false;
          if (!disposed) {
            Object.assign(light, light.saved);
            paint();
          }
        }
      };
      return {
        light,
        update(current) {
          if (drag && (!current.movable || !samePoint(light.saved, current))) cancel();
          light.saved = { x: current.x, y: current.y };
          if (!drag && !saving) Object.assign(light, light.saved);
          light.movable = current.movable;
          light.diameter = current.diameter;
          light.name = current.name;
          light.casterId = current.casterId;
          light.exempt = current.exempt;
          grip.setAttribute("aria-label", label());
          grip.setAttribute("aria-disabled", String(!light.movable));
        },
        remove() {
          disposed = true;
          endDrag();
          unfollow();
          ring.remove();
        },
      };
    }

    function render() {
      const keep = new Set();
      const all = roster();
      const turn = activeId();
      const actor = all.find(i => i.id === turn)?.extraActionSourceInstanceId || turn;
      const tokens = view.store.getState().tokens;
      lights = [];
      for (const row of all) {
        const center = row.effects?.shroud_light;
        const diameter = Number(row.effects?.night_shroud);
        if (row.isExtraAction || row.extraActionSourceInstanceId || !center?.id || !(diameter > 0)) continue;
        const token = tokens[row.mapTokenId];
        const mine = !preview() && scene.role === "player" && token && scene.controlsToken(token);
        const current = { ...center, diameter, name: row.name, casterId: row.mapTokenId, exempt: !!mine,
          movable: gm() || (!!mine && (!turn || actor === row.id)) };
        if (!gm() && !mine) {
          lights.push(current);
          continue;
        }
        keep.add(center.id);
        const handle = markers.get(center.id) || marker(current);
        markers.set(center.id, handle);
        handle.update(current);
        lights.push(handle.light);
      }
      for (const [id, handle] of markers) {
        if (!keep.has(id)) { handle.remove(); markers.delete(id); }
      }
      paint();
    }
    return { render, stop() {
      for (const handle of markers.values()) handle.remove();
      markers.clear();
      lights = [];
      paint();
    } };
  };
})(window);
