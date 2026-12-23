// Acciones de ficha. El motor abre el menú y sigue el token visible, sin conocer las reglas de la crónica.
(function initTokenMagic(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const states = [
    ["flying", "Volando", "feather", "batwing-emblem"],
    ["blinded", "Cegado", "eye-off", "blinded"],
    ["hidden", "Escondido", "venetian-mask", "invisible"],
    ["prone", "Derribado", "arrow-down-to-line", "prone"],
  ];
  const icons = {
    toggleObfuscation: "venetian-mask", toggleCondition: "feather",
    night_shroud: "eclipse", silence_sphere: "volume-x", summonTentacles: "waves", toggleSense: "eye",
  };

  function bind({ opening, panel, notify, gm, participants, numberBadge, preview, roster, activeId }) {
    const { view, scene } = opening;
    const shrouds = ns.bindShrouds({ opening, panel, notify, gm, preview, roster, activeId });
    const marks = new Map(), listeners = new Set(), pending = new Set();
    let stopped = false;
    const tokens = () => view.store.getState().tokens;
    const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
    const refresh = () => { for (const fn of [...listeners]) if (listeners.has(fn)) fn(); };
    function participant(id) {
      const token = tokens()[id];
      if (!token || preview() || (!gm() && (token.hidden || !scene.controlsToken(token)))) return null;
      const row = roster().find((r) => !r.isExtraAction && ((r.mapTokenId || r.id) === id ||
        (token.characterSheetId && token.characterSheetId === r.characterSheetId)));
      if (!row) return null;
      const ref = participants.get(row, false);
      return ref.canRead && ref.token ? { ...row, ...ref } : null;
    }

    async function change(id, key, value) {
      const item = participant(id);
      if (!item || pending.has(item.id) || stopped) return;
      pending.add(item.id);
      refresh();
      try {
        const { error } = await global.supabase.rpc("change_map_trait", {
          p_encounter_id: opening.encounterId, p_token_id: item.token.id, p_key: key, p_value: value,
        });
        if (error) throw error;
      } catch (err) {
        if (!stopped && key === "dismiss_summon") notify("No se pudo retirar la invocación.", true);
        else if (!stopped) notify(err.code === "42501" ? "Revisá el turno y las disciplinas de la ficha."
          : "No se pudo aplicar el cambio. Volvé a intentarlo.", true);
      } finally {
        pending.delete(item.id);
        refresh();
      }
    }
    function entries(id) {
      const first = participant(id);
      if (!first) return [];
      const conditions = () => {
        const item = participant(id);
        if (!item) return [];
        return states.map(([key, label, icon]) => {
          const checked = !!item.conditions?.[key];
          const linked = key === "hidden" && item.effects?.obfuscateActive;
          return { type: "item", label, icon, checked, keepOpen: true, detail: linked ? "Ofuscación" : undefined,
            disabled: pending.has(item.id) || !!linked, onClick: () => change(id, key, checked ? 0 : 1) };
        });
      };
      const result = [{ type: "submenu", label: "Estados", icon: "activity", children: conditions, subscribe }];
      const settings = new Map();
      const powers = () => {
        const item = participant(id);
        if (!item) return [];
        const active = roster().find((r) => r.id === activeId());
        const wait = !gm() && activeId() && (active?.extraActionSourceInstanceId || activeId()) !== item.id;
        const effects = item.effects || {};
        const rows = [];
        const known = new Set(item.profile?.availablePowers || item.delegatedPowers || []);
        for (const power of global.AEEncounterPowers.MAP_POWERS) {
          const action = power.mapAction;
          const kind = action.effectType || action.type;
          const count = kind === "summonTentacles";
          const diameter = kind === "night_shroud";
          const current = count ? Object.values(tokens()).filter((t) => t.resource?.summonedBy === item.id).length
            : diameter ? effects.night_shroud : kind === "silence_sphere" ? effects.silence_sphere
            : kind === "toggleObfuscation" ? effects.obfuscateActive
            : kind === "toggleSense" ? effects.senses?.[action.sense] : item.conditions?.[action.condition];
          // Se puede retirar una invocación o un área aunque luego cambie la ficha.
          // Volando también se quita desde Estados, incluso sin la disciplina Vuelo.
          if (!known.has(power) && (!current || kind === "toggleCondition")) continue;
          const value = settings.get(kind) ?? action.defaultCount ?? action.defaultDiameterMeters ?? 1;
          const disabled = pending.has(item.id) || (!!wait && !current);
          rows.push({ type: "item", icon: icons[kind], label: count && current ? "Retirar brazos" : power.label,
            detail: wait && !current ? "Fuera de turno" : kind === "silence_sphere" ? "Radio " + action.radiusMeters + " m"
              : diameter && current ? "Ø " + current + " m" : count && current ? String(current) : undefined,
            checked: !!current, disabled, keepOpen: true, onClick: () => change(id, power.id, current ? 0 : value) });
          if (!current && !disabled && (count || diameter)) {
            const step = count ? 1 : 0.5;
            const adjust = (delta) => {
              settings.set(kind, Math.min(count ? action.maxCount : action.maxDiameterMeters,
                Math.max(count ? action.minCount : action.minDiameterMeters, value + delta)));
              refresh();
            };
            rows.push({ type: "item", label: count ? "Cantidad" : "Diámetro", keepOpen: true, onClick() {},
              stepper: { value: value + (count ? "" : " m"), canDecrement: value > step,
                onIncrement: () => adjust(step), onDecrement: () => adjust(-step) } });
          }
        }
        return rows;
      };
      if (powers().length) result.push({ type: "submenu", label: "Poderes", icon: "sparkles", children: powers, subscribe });
      const resource = first.token.resource;
      if (first.isSummon && resource?.summonType && resource.summonedBy === first.followsId) {
        result.push({ type: "item", label: "Retirar invocación", icon: "trash", destructive: true,
          replacesRemove: true, disabled: pending.has(first.id), onClick: () => change(id, "dismiss_summon", 0) });
      }
      return result;
    }

    // Solo se consideran los centros que ve esta cámara. La posición en pantalla
    // incluye los arrastres locales y remotos. El alcance se mide sobre el suelo.
    const spheres = new Set();
    function updateSilence(mark) {
      if (!mark.mute) return;
      let inside = false;
      for (const source of spheres) {
        if (mark.visible && source.visible && Math.hypot(mark.x - source.x, mark.y - source.y) <= source.range + 1e-6) {
          inside = true;
          break;
        }
      }
      if (mark.mute.hidden !== !inside) mark.mute.hidden = !inside;
    }
    function refreshSilence() {
      for (const mark of marks.values()) updateSilence(mark);
    }

    function marker(row, grid, tracking) {
      const flags = states.filter(([key]) => row.conditions?.[key]);
      const silent = !!row.effects?.silence_sphere;
      const veil = !!row.effects?.obfuscateActive;
      const id = row.token.id;
      const key = JSON.stringify([row.serial, row.token.color, flags, silent, tracking, veil, grid.size, grid.metersPerCell]);
      if (marks.get(id)?.key === key) return;
      marks.get(id)?.remove();
      const anchor = document.createElement("div");
      anchor.className = "map-traits";
      anchor.hidden = true;
      const badges = document.createElement("span");
      badges.className = "map-traits__badges";
      for (const [kind, name, , file] of flags) {
        const icon = document.createElement("img");
        icon.src = "images/svgs/" + file + ".svg";
        icon.alt = kind === "hidden" && veil ? "Ofuscación" : name;
        if (kind === "hidden" && veil) icon.className = "is-veiled";
        badges.append(icon);
      }
      anchor.append(badges);
      const mark = { key, visible: false };
      marks.set(id, mark);
      let range = 0, stopFloor;
      if (silent) {
        const action = global.AEEncounterPowers.getPowerById("power_quietus_silence_sphere").mapAction;
        range = action.radiusMeters * grid.size / grid.metersPerCell;
        stopFloor = view.trackFloorRange?.(() => ({ kind: "silence", tokenId: id, radius: action.radiusMeters }));
        const ring = document.createElement("span");
        ring.className = "map-traits__area is-silent";
        ring.setAttribute("aria-hidden", "true");
        ring.style.setProperty("--diameter", String(2 * range));
        anchor.prepend(ring);
        spheres.add(mark);
      }
      if (tracking) {
        const mute = document.createElement("span");
        mute.className = "map-silence-badge" + (silent ? " is-source" : "");
        mute.setAttribute("role", "img");
        mute.setAttribute("aria-label", silent ? "Esfera de Silencio activa" : "Dentro de una Esfera de Silencio");
        mute.hidden = true;
        mute.append(ns.atlasControls.icon(icons.silence_sphere));
        global.ABNMapEngine?.drawAtlasIcons?.(mute);
        anchor.append(mute);
        mark.mute = mute;
      }
      if (row.serial) anchor.append(numberBadge(row.token, row.serial));
      panel.before(anchor);
      const unfollow = view.followToken(id, (x, y, radius, scale, lift = 0, marker) => {
        anchor.hidden = !radius;
        if (tracking) {
          // En perspectiva los píxeles de pantalla ya no miden distancias.
          mark.visible = !!marker || !!radius;
          mark.x = marker?.groundX ?? x;
          mark.y = marker?.groundY ?? y + lift;
          mark.range = range * scale;
          if (silent) refreshSilence();
          else updateSilence(mark);
        }
        if (!radius) return;
        anchor.classList.toggle("is-spatial", !!marker);
        anchor.style.setProperty("--half-height", (marker?.halfHeight ?? radius) + "px");
        anchor.style.transform = "translate(" + x + "px," + y + "px)";
        if (silent) anchor.style.setProperty("--flight-lift", lift + "px");
        anchor.style.setProperty("--scale", String(scale));
        anchor.style.setProperty("--radius", radius + "px");
      }, range);
      mark.remove = () => { spheres.delete(mark); stopFloor?.(); unfollow(); anchor.remove(); };
    }
    function render(rows) {
      const keep = new Set(), flying = new Set();
      const tracking = rows.some(row => row.token && !row.isExtraAction && row.effects?.silence_sphere);
      const grid = view.store.getState().grid;
      for (const row of rows) {
        if (!row.token || row.isExtraAction) continue;
        if (row.conditions?.flying) flying.add(row.token.id);
        if (!tracking && !row.serial && !states.some(([k]) => row.conditions?.[k])) continue;
        keep.add(row.token.id);
        marker(row, grid, tracking);
      }
      shrouds.render();
      // Los sentidos encendidos por un poder, por ficha: el motor los suma a los que la ficha ya tiene.
      view.setSenses(roster().flatMap((row) => {
        const on = Object.entries(row.effects?.senses || {}).filter(([, value]) => value).map(([id]) => id);
        return on.length && row.mapTokenId && !row.isExtraAction && !row.extraActionSourceInstanceId ? [[row.mapTokenId, on]] : [];
      }));
      view.setFlyingTokens?.(flying);
      for (const [id, mark] of marks) if (!keep.has(id)) { mark.remove(); marks.delete(id); }
      if (tracking) refreshSilence();
      refresh();
    }
    return { entries, render, stop() {
      stopped = true;
      shrouds.stop();
      view.setFlyingTokens?.(new Set());
      listeners.clear();
      for (const mark of marks.values()) mark.remove();
      marks.clear();
    } };
  }
  ns.tokenMagic = { bind };
})(window);
