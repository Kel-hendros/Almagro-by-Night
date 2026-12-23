// La visión pertenece al jugador. El Narrador recibe los avisos por el mismo
// canal del encuentro, incluso si tenía la iniciativa plegada o recarga la mesa.
(function initDiscovery(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  function bind({ opening, gm, panel, alerts, element, notify, apply, combat }) {
    const { scene, view } = opening;
    const pause = panel.querySelector("#map-turns-pause");
    const card = element("section", "explore-alert");
    card.setAttribute("aria-live", "polite");
    card.hidden = true;
    alerts.append(card);
    let data, disposed = false, busy = false, retry, pending;
    const rules = () => Object.values(data?.discoveries || {});
    const action = (label, run, primary = false) => {
      const button = element("button", "btn btn--sm " + (primary ? "btn--primary" : "btn--secondary"), label);
      button.type = "button";
      button.onclick = () => { if (!disposed && gm() && !busy) run(); };
      return button;
    };
    async function send(op, args = {}) {
      const before = data;
      if (disposed || (op !== "fire" && (!gm() || busy))) return;
      busy = true;
      pause.disabled = card.inert = true;
      try {
        const result = await global.supabase.rpc("map_discovery", {
          p_scene_id: scene.scene.id, p_op: op, ...args,
        });
        if (result.error) throw result.error;
        if (!disposed && data === before) apply(result.data);
        return true;
      } catch {
        if (disposed) return;
        if (op === "fire") {
          // No dar pistas al jugador ante un cambio de escena o una reconexión.
          retry = setTimeout(() => { retry = null; view.refreshPermissions(); }, 3000);
        } else notify("No se pudo actualizar la exploración. Volvé a intentar.", true);
      } finally {
        pending = null;
        busy = false;
        if (!disposed) {
          pause.disabled = card.inert = false;
          if (op === "fire") view.refreshPermissions();
        }
      }
    }
    function menu(kind, id) {
      if (!gm() || !data) return [];
      if (kind === "npc") {
        const t = view.store.getState().tokens[id];
        if (t?.characterSheetId || t?.resource?.summonedBy || !["npc", "archetype"].includes(t?.resource?.kind)) return [];
      }
      const rule = data.discoveries?.[kind + ":" + id];
      const option = (mode, label, icon) => ({
        type: "item", label, icon, checked: (rule?.mode || "none") === mode,
        onClick: () => {
          if (mode !== (rule?.mode || "none"))
            return send("configure", { p_kind: kind, p_target: id, p_mode: mode });
        },
      });
      const children = [
        option("none", "Nada", "minus"),
        option("notify", "Avisar al Narrador", "bell"),
        option("pause", "Avisar y pausar", "pause"),
      ];
      if (rule?.firedBy) children.push({
        type: "item", label: "Volver a activar", icon: "rotate-ccw",
        onClick: () => send("configure", { p_kind: kind, p_target: id, p_mode: rule.mode }),
      });
      return [{ type: "submenu", icon: "eye",
        label: (kind === "npc" ? "Al ser descubierto" : "Al ver este POI") + (rule?.firedBy ? " · Ya activado" : ""),
        children }];
    }
    function checkSight(visible) {
      // «Ver como» nunca participa. Solo se evalúa la visión confirmada del grupo.
      if (disposed || busy || retry || scene.role !== "player" || !data?.exploreId || !data.discoveries) return;
      const { tokens, pins } = view.store.getState();
      const actor = data.instances.find(i => i.isPC && i.explore && scene.ownsSheet(i.characterSheetId)
        && tokens[i.mapTokenId] && !tokens[i.mapTokenId].hidden);
      if (!actor) return;
      // Si varios puntos aparecen juntos, primero detener la mesa. Al confirmar
      // se recalcula la visibilidad de los demás con el estado más reciente.
      for (const rule of rules()) {
        if (rule.firedBy) continue;
        if (rule.kind === "npc") {
          const t = tokens[rule.id];
          const row = data.instances.find(i => i.mapTokenId === rule.id && !i.isExtraAction);
          if (!t || t.hidden || !row?.visible || row.conditions?.hidden || row.effects?.obfuscateActive ||
              scene.controlsToken(t) || !visible(t)) continue;
        } else {
          // Los POI revelados necesitan alcance. De los privados solo recibimos
          // el punto del disparador, que sigue funcionando sin revelar la nota.
          if (pins?.[rule.id]?.readable ? !view.pinVisible(rule.id) : !visible(rule)) continue;
        }
        pending = rule;
        if (rule.mode === "pause") break;
      }
      if (!pending) return;
      void send("fire", { p_kind: pending.kind, p_target: pending.id, p_key: pending.key, p_actor: actor.id });
    }
    const unread = () => rules().filter(rule => rule.firedBy && !rule.ack);
    const dismiss = rule => send("ack", { p_kind: rule.kind, p_target: rule.id, p_key: rule.key });

    // Cerrar únicamente los avisos que el narrador tenía a la vista al decidir.
    // Reanudar ya confirma las pausas en la mesa. Mantener la pausa no toca el turno.
    async function decide(paused, alerts) {
      if (paused && !data.explorePaused && !await send("pause")) return;
      for (const rule of alerts) {
        if (!paused && rule.mode === "pause") continue;
        if (!data?.exploreId || !await dismiss(rule)) return;
      }
      if (paused || !data?.explorePaused) return;
      const newPause = unread().some(rule => rule.mode === "pause" && !alerts.some(a => a.key === rule.key));
      if (!newPause) await send("resume");
    }
    pause.onclick = event => {
      event.stopPropagation();
      event.preventDefault();
      if (data?.exploreId) void decide(!data.explorePaused, unread());
    };
    function render(snapshot) {
      data = snapshot;
      const paused = !!data?.explorePaused;
      pause.hidden = !gm() || !data?.exploreId;
      if (!pause.hidden) {
        pause.title = paused ? "Continuar exploración" : "Pausar exploración";
        pause.setAttribute("aria-label", pause.title);
        pause.replaceChildren(ns.atlasControls.icon(paused ? "play" : "pause"));
        global.ABNMapEngine?.drawAtlasIcons?.(pause);
      }
      card.replaceChildren();
      card.hidden = true;
      if (!gm() || !data?.exploreId) return;
      const alerts = unread();
      if (!alerts.length) return;
      card.hidden = false;
      const title = element("strong", "explore-alert-title", paused ? "Exploración pausada" : "Descubrimiento");
      title.prepend(ns.atlasControls.icon(paused ? "circle-pause" : "bell"));
      card.append(title);
      const state = view.store.getState();
      for (const rule of alerts) {
        const who = data.instances.find(i => i.id === rule.firedBy)?.name || "Un jugador";
        const pin = rule.kind === "pin";
        const name = pin ? state.pins[rule.id]?.name || "un punto de interés" : state.tokens[rule.id]?.name || "un PNJ";
        const row = element("div", "explore-alert-row");
        row.append(element("span", "", who + (pin ? " vio " : " descubrió a ") + name),
          action("Centrar", () => pin ? view.centerPin(rule.id) : view.centerToken(rule.id)));
        if (rule.mode !== "pause") {
          const ack = action("", () => dismiss(rule));
          ack.className = "btn-icon";
          ack.title = "Descartar aviso";
          ack.setAttribute("aria-label", ack.title);
          ack.append(ns.atlasControls.icon("x"));
          row.append(ack);
        }
        card.append(row);
      }
      const actions = element("div", "explore-alert-actions");
      actions.append(
        action(paused ? "Dejar en pausa" : "Pausar", () => decide(true, alerts)),
        action("Pasar a combate", combat),
        action("Continuar", () => decide(false, alerts), true),
      );
      card.append(actions);
      global.ABNMapEngine?.drawAtlasIcons?.(card);
    }
    return {
      checkSight, menu, render,
      pendingPause: () => pending?.mode === "pause",
      stop() { disposed = true; clearTimeout(retry); card.remove(); pause.onclick = null; pause.disabled = false; },
    };
  }
  ns.discovery = { bind };
})(window);
