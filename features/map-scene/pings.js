// Señales efímeras en coordenadas de la escena. El nombre y el color viajan
// con la señal para que se vea igual en todas las cámaras.
(function initPings(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const lifetime = 2800;
  const hues = [184, 329, 105, 263, 14, 213, 69, 155];

  async function playerHue(chronicleId) {
    const [me, { data }] = await Promise.all([
      global.ABNPlayer.getId(),
      global.supabase.from("chronicle_participants").select("player_id,role").eq("chronicle_id", chronicleId),
    ]);
    // Un color por cuenta, aunque controle varias fichas y seguidores.
    const players = (data || []).filter(p => p.role !== "narrator").map(p => p.player_id).sort();
    const index = players.indexOf(me);
    if (index < 0) return null;
    return hues[index] ?? (index * 137.508) % 360;
  }

  ns.bindPings = function (opening, participants, element) {
    const { scene, view } = opening;
    const host = document.getElementById("map-scene-canvas");
    const live = new Set();
    let hue = 44, last = -Infinity;
    if (scene.role === "player") {
      // La escena ya conoce las fichas propias. Sirven mientras carga la crónica.
      const ids = [...new Set(Object.values(view.store.getState().tokens || {}).map(t => t.characterSheetId).filter(Boolean))].sort();
      const i = Math.max(0, ids.findIndex(id => scene.ownsSheet(id)));
      hue = hues[i % hues.length];
      void playerHue(scene.scene.chronicleId).then(value => { hue = value ?? hue; }).catch(() => {});
    }

    function show(ping) {
      if (!ping || !Number.isFinite(ping.x) || !Number.isFinite(ping.y) ||
          !Number.isFinite(ping.hue) || ping.hue < 0 || ping.hue >= 360 || typeof ping.name !== "string") return;
      if (live.size >= 8) live.values().next().value();
      const mark = element("div", "map-ping");
      const name = element("span", "map-ping-name", ping.name.slice(0, 64));
      mark.style.setProperty("--ping-hue", String(ping.hue));
      mark.setAttribute("role", "status");
      mark.append(element("span", "map-ping-halo"), element("span", "map-ping-ankh"), name);
      host.append(mark);
      const place = (x, y, spatial = false, behind = false) => {
        mark.hidden = behind;
        if (behind) return;
        mark.classList.toggle("is-spatial", spatial);
        // Si la cámara mira otro lugar, señalar la dirección sin moverla.
        const width = host.clientWidth, height = host.clientHeight;
        const outside = x < 0 || x > width || y < 0 || y > height;
        const left = outside ? Math.max(42, Math.min(width - 42, x)) : x;
        const top = outside ? Math.max(76, Math.min(height - 55, y)) : y;
        mark.style.transform = `translate3d(${left}px,${top}px,0)`;
        mark.classList.toggle("is-away", outside);
        if (outside) mark.style.setProperty("--direction", Math.atan2(y - top, x - left) + "rad");
        const half = name.offsetWidth / 2 + 6;
        name.style.left = Math.max(half - left, Math.min(0, width - half - left)) + "px";
        mark.classList.toggle("is-low", top > height - 44);
        mark.classList.toggle("is-high", top < 70);
      };
      const untrack = opening.spatial
        ? opening.spatial.followPing(ping, place)
        : view.followArea({ x: ping.x, y: ping.y, diameter: 0 }, place);
      const timer = global.setTimeout(remove, lifetime);
      function remove() {
        live.delete(remove);
        global.clearTimeout(timer);
        untrack();
        mark.remove();
      }
      live.add(remove);
    }

    function signal(event) {
      if (event.target.tagName !== "CANVAS" || event.button !== 0 || event.defaultPrevented ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          scene.scene.status !== "in_game" || view.tool !== "move" || !opening.canPing()) return;
      const now = performance.now();
      if (now - last < 400) return;
      const point = (opening.spatial || view).pingPosition(event.clientX, event.clientY);
      if (!point) return;
      last = now;
      const ping = { ...point, hue, name: participants.pingName().slice(0, 64) };
      show(ping);
      scene.sendPing(ping);
    }
    host.addEventListener("dblclick", signal);
    return { show, stop() {
      host.removeEventListener("dblclick", signal);
      for (const remove of live) remove();
    } };
  };
})(window);
