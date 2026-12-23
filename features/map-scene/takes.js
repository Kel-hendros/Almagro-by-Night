// Llevarse el objeto de un POI. El jugador lo pide; el Narrador aprueba o rechaza.
// El pedido vive en el encuentro (`takes`, por POI): sobrevive a una recarga y, mientras
// espera, la mesa no sale del turno activo y la exploración queda en pausa.
(function initTakes(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  function bind({ opening, gm, alerts, element, notify, apply }) {
    const { scene, view } = opening;
    const card = element("section", "explore-alert take-alert");
    card.setAttribute("aria-live", "polite");
    card.hidden = true;
    alerts.append(card);
    let data, disposed = false, busy = false, seen = null;

    async function send(pin, op, actor = null) {
      const before = data;
      if (disposed || busy) return false;
      busy = true;
      card.inert = true;
      try {
        const result = await global.supabase.rpc("map_pin_take", { p_pin_id: pin, p_op: op, p_actor: actor });
        if (result.error) throw result.error;
        if (!disposed && data === before && result.data) apply(result.data);
        return true;
      } catch {
        if (!disposed) notify(op === "approve"
          ? "No se pudo entregar el objeto. Revisá que puedas abrir su ficha y volvé a intentar."
          : "No se pudo enviar. Volvé a intentar.", true);
        return false;
      } finally {
        busy = false;
        if (!disposed) card.inert = false;
      }
    }

    const mine = (pin) => (data?.takes?.[pin] || []).find((ask) => scene.ownsSheet(ask.sheet));

    /** Lo que la nota de un POI le ofrece a quien la lee, o nada si no se puede llevar ahora. */
    function offer(note) {
      if (disposed || !note?.takeable || !note.id || note.canEdit || !data) return null;
      if (scene.scene.status !== "in_game") return null;
      const actor = data.instances?.find((i) => i.isPC && !i.isExtraAction && i.characterSheetId
        && i.mapTokenId === note.reacherTokenId);
      if (!actor) return null;
      // «Ver como» muestra el botón, pero el pedido es del jugador.
      if (scene.role !== "player") return { preview: true };
      return {
        asked: !!mine(note.id),
        async ask() {
          const sent = await send(note.id, "ask", actor.id);
          if (sent) notify("Le pediste al Narrador llevártelo. Esperá su respuesta.");
          return sent;
        },
        cancel: () => send(note.id, "cancel"),
      };
    }

    function answers() {
      const fresh = Object.entries(data?.takeResults || {}).filter(([sheet]) => scene.ownsSheet(sheet));
      // Lo que ya estaba respondido al entrar no se vuelve a avisar.
      if (!seen) { seen = new Set(fresh.map(([, r]) => r.key)); return; }
      for (const [, result] of fresh) {
        if (seen.has(result.key)) continue;
        seen.add(result.key);
        notify(result.ok ? "Te lo llevaste. La ficha quedó en manos de tu personaje." : "No te lo pudiste llevar.", !result.ok);
      }
    }

    function render(snapshot) {
      data = snapshot;
      card.replaceChildren();
      card.hidden = true;
      if (!data) return;
      if (scene.role === "player") answers();
      if (!gm()) return;
      const pins = view.store.getState().pins;
      const asks = Object.entries(data.takes || {}).flatMap(([pin, list]) => list.map((ask) => ({ pin, ...ask })));
      if (!asks.length) return;
      card.hidden = false;
      const title = element("strong", "explore-alert-title", asks.length > 1 ? "Pedidos de llevar" : "Pedido de llevar");
      title.prepend(ns.atlasControls.icon("hand"));
      card.append(title);
      for (const ask of asks) {
        const who = data.instances?.find((i) => i.id === ask.actor)?.name || "Un jugador";
        const what = pins[ask.pin]?.name || "este objeto";
        const row = element("div", "explore-alert-row");
        const button = (label, variant, run) => {
          const node = element("button", "btn btn--sm " + variant, label);
          node.type = "button";
          node.onclick = () => { if (!disposed && gm()) void run(); };
          return node;
        };
        row.append(
          element("span", "", `${who} quiere llevarse ${what}`),
          button("Centrar", "btn--secondary", () => view.centerPin(ask.pin)),
          button("Rechazar", "btn--secondary", () => send(ask.pin, "deny", ask.actor)),
          button("Aprobar", "btn--primary", () => send(ask.pin, "approve", ask.actor)),
        );
        card.append(row);
      }
      card.append(element("p", "take-alert-hint", data.exploreId
        ? "La exploración queda en pausa hasta que respondas."
        : "No se puede pasar de turno hasta que respondas."));
      global.ABNMapEngine?.drawAtlasIcons?.(card);
    }

    return {
      offer, render,
      pending: () => !!data?.takes,
      stop() { disposed = true; card.remove(); },
    };
  }
  ns.takes = { bind };
})(window);
