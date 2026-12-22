// El Manto vive con su invocador en el encuentro, pero su centro está en el mapa.
(function initShrouds(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  // La conversión a JSON en la base puede redondear las coordenadas.
  const samePoint = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
  const point = ({ x, y }) => ({ x, y });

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
      let drag, saving, queued, disposed = false;
      let remote = point(light), saved = remote;
      // El canal puede confirmar varios movimientos después de que sus RPC terminen.
      const echoes = [];
      const label = () => "Manto de la Noche · " + light.name;
      ns.atlasControls.tooltip(grip, () => ({ label: label(),
        subtitle: "Ø " + light.diameter + " m · " + (light.movable ? "Arrastrar para mover" : "Fuera de turno") }));

      function endDrag() {
        const held = drag;
        drag = null;
        held?.listeners.abort();
        grip.classList.remove("is-dragging");
        if (held && grip.hasPointerCapture(held.pointer)) grip.releasePointerCapture(held.pointer);
      }
      function restore() {
        if (disposed || drag) return;
        Object.assign(light, queued || saving || saved);
        paint();
      }

      async function save(destination) {
        // Serializar los envíos sin bloquear el próximo arrastre.
        if (saving) {
          queued = destination;
          return;
        }
        saving = destination;
        echoes.push(destination);
        try {
          const { error } = await global.supabase.rpc("move_map_shroud", {
            p_encounter_id: opening.encounterId, p_light_id: light.id,
            p_x: destination.x, p_y: destination.y,
          });
          if (error) throw error;
          if (echoes.includes(destination)) saved = destination;
        } catch (error) {
          const index = echoes.indexOf(destination);
          if (index >= 0) echoes.splice(index, 1);
          if (!disposed) {
            if (error.code !== "42501") console.warn("No se pudo guardar el Manto", error.code, error.message);
            notify(error.code === "42501" ? "Revisá el turno del invocador." : "No se pudo mover el Manto.", true);
          }
        } finally {
          saving = null;
          const next = queued;
          queued = null;
          if (!disposed && light.movable && next && !samePoint(next, saved)) void save(next);
          restore();
        }
      }

      function cancel(event) {
        if (!drag || (event.type !== "blur" && drag.pointer !== event.pointerId)) return;
        endDrag();
        restore();
      }

      function finish(event) {
        if (drag?.pointer !== event.pointerId) return;
        // Puede faltar el último pointermove. Al soltar, manda la posición final.
        if (event.type === "pointerup") moveTo(event);
        const moved = !samePoint(light, drag.start);
        endDrag();
        if (light.movable && moved) void save(point(light));
        else restore();
      }

      function moveTo(event) {
        if (event.clientX === drag.x && event.clientY === drag.y) Object.assign(light, drag.start);
        else Object.assign(light, view.lightPosition(event.clientX + drag.dx, event.clientY + drag.dy));
        paint();
      }

      function move(event) {
        if (drag?.pointer !== event.pointerId) return;
        // Si el mouse se soltó fuera del iframe, conservar el último punto del mapa.
        if (event.pointerType === "mouse" && event.buttons === 0) finish(event);
        else moveTo(event);
      }

      grip.onpointerdown = event => {
        if (event.button !== 0 || drag || !light.movable) return;
        event.preventDefault();
        const rect = ring.getBoundingClientRect();
        const listeners = new AbortController();
        drag = { pointer: event.pointerId, start: point(light), listeners,
          x: event.clientX, y: event.clientY,
          dx: rect.left + rect.width / 2 - event.clientX, dy: rect.top + rect.height / 2 - event.clientY };
        // La captura ayuda al salir del mapa, pero perderla no cancela el gesto.
        // También recibimos el final si lo entrega el canvas o el panel de iniciativa.
        const options = { capture: true, signal: listeners.signal };
        global.addEventListener("pointermove", move, options);
        global.addEventListener("pointerup", finish, options);
        global.addEventListener("pointercancel", cancel, options);
        global.addEventListener("blur", cancel, { signal: listeners.signal });
        grip.classList.add("is-dragging");
        try { grip.setPointerCapture(event.pointerId); } catch { /* Sigue escuchando en la ventana. */ }
      };
      return {
        light,
        update(current) {
          // Un repintado de iniciativa con los mismos datos no es un movimiento.
          if (!samePoint(remote, current)) {
            remote = point(current);
            const index = echoes.findIndex(pos => samePoint(pos, remote));
            if (index >= 0) {
              echoes.splice(0, index + 1);
              if (!echoes.length) saved = remote;
            } else {
              // Movimiento de otra vista. Conservar el envío aún sin confirmar.
              const pending = echoes.includes(saving);
              echoes.length = 0;
              if (pending) echoes.push(saving);
              saved = remote;
            }
          }
          if (!current.movable) {
            queued = null;
            if (drag) endDrag();
          }
          if (!drag && !saving) Object.assign(light, saved);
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
        const current = { ...center, diameter, name: row.name, casterId: row.mapTokenId, exempt: !!mine || (preview() && !!opening.playerPreview?.controls(token)),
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
