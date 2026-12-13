// Datos privados para la fila de iniciativa. Nunca se copian a encounters.data.
(function initParticipants(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const health = ["Magullado", "Lastimado", "Lesionado", "Herido", "Malherido", "Tullido", "Incapacitado"];
  const fields = ["destreza-value", "astucia-value", "tempDestreza", "disciplines", "movement",
    ...health.map((name) => name.toLowerCase() + "-value")];
  const select = ["id", "name", ...fields.map((key, i) => 'f' + i + ':data->"' + key + '"')].join(",");
  const number = (n) => parseInt(n, 10) || 0;

  function describe(token, row, sheet, entity) {
    const resource = token?.resource;
    const npc = resource?.kind === "archetype" ? resource : entity || row;
    const traits = Array.isArray(npc.groups) ? npc.groups.flatMap((g) => g?.fields || []) : [];
    const stat = (name) => number(traits.find((f) => f?.name === name)?.value ?? npc.stats?.[name]);
    const dex = sheet ? number(sheet["destreza-value"]) + number(sheet.tempDestreza) : stat("Destreza");
    const wits = sheet ? number(sheet["astucia-value"]) : stat("Astucia");
    const pcHealth = sheet ? health.map((name) => number(sheet[name.toLowerCase() + "-value"])) : row.pcHealth;
    const worst = pcHealth?.findLastIndex((v) => v > 0) ?? -1;
    const max = pcHealth?.length || number(npc.maxHealth) || 7;
    const remaining = pcHealth ? max - pcHealth.filter((v) => v > 0).length : number(npc.health ?? max);
    const wounds = pcHealth ? [1, 2, 3].map((kind) => pcHealth.filter((n) => n === kind).length)
      : npc.wounds || [max - remaining, 0, 0];
    const speeds = sheet?.movement?.speeds ?? token?.speeds ?? global.ABNSheetMovement.speedsFor(dex, worst);
    const disciplines = global.AEEncounterPowers.disciplinesOf(npc, sheet);
    const availablePowers = global.AEEncounterPowers.powersOf(disciplines);
    return {
      stamina: Math.max(0, stat("Resistencia")), fortitude: disciplines.find((d) => d.id === 11)?.level || 0,
      dex, wits, pcHealth, max, remaining, wounds, condition: health[worst],
      speeds: Array.isArray(speeds) ? speeds : [],
      // El daño de la mesa puede ser más reciente que movement.speeds en la ficha.
      combatRange: global.ABNSheetMovement.combatRange(dex, pcHealth ? worst : max - remaining - 1),
      disciplines: disciplines.map((disc) => {
        const name = disc.name || global.DISCIPLINE_REPO.find((d) => d.id === disc.id)?.name_es;
        return (name || "Disciplina") + " " + disc.level;
      }),
      availablePowers,
      powers: availablePowers.map((p) => p.label),
      down: remaining <= 0 || worst === 6 || ["dead", "incapacitated"].includes(row.status),
    };
  }

  // Una lectura agrupada para el narrador o para las fichas que controla el jugador.
  // Cambiar de posición no invalida la ficha ni reconstruye la lista.
  function watch(opening, onChange) {
    const { scene, view } = opening;
    const db = global.supabase;
    const gm = scene.role === "narrator";
    let sheets = new Map(), entities = new Map();
    // En la persiana puede estar abierta otra ficha propia, incluso sin token.
    let embeddedSheet;
    if (!gm && global.parent !== global) {
      try {
        const id = global.parent.ABNActiveCharacterSheet?.service?.getSheetIdFromHash();
        if (id && scene.ownsSheet(id)) embeddedSheet = id;
      } catch { /* Un marco externo no comparte su ruta. */ }
    }
    let channel, disposed = false, revision = 0, signature = "", previous = new Map();
    const getTokens = () => view?.store.getState().tokens || {};
    const allowed = (t) => gm || (!t.hidden && scene.controlsToken(t));
    const ownSheet = (t) => t.characterSheetId && (gm || scene.ownsSheet(t.characterSheetId));
    let delegated = [], powers = {};
    let ids = [], npcs = [];
    async function refresh() {
      if (disposed) return;
      const mine = ++revision;
      const [people, world, actions] = await Promise.all([
        ids.length ? db.from("character_sheets").select(select).in("id", ids) : {},
        npcs.length ? db.from("chronicle_entities").select("id,props").eq("chronicle_id", scene.scene.chronicleId)
          .eq("kind", "npc").in("id", npcs) : {},
        delegated.length ? db.rpc("follower_powers", { p_encounter_id: opening.encounterId }) : {},
      ]);
      if (disposed || mine !== revision) return;
      powers = actions.data || {};
      sheets = new Map((people.data || []).map((r) => [r.id, {
        name: r.name, ...Object.fromEntries(fields.map((key, i) => [key, r["f" + i]])),
      }]));
      entities = new Map((world.data || []).map((r) => [r.id, r.props]));
      onChange();
    }
    function update(force = false) {
      const tokens = Object.values(getTokens()).filter((t) => !["decor", "object"].includes(t.resource?.kind));
      if (!force && previous.size === tokens.length && tokens.every((t) => {
        const p = previous.get(t.id);
        return p && p.characterSheetId === t.characterSheetId && p.hidden === t.hidden && p.resource === t.resource &&
          p.name === t.name && p.color === t.color && p.imageUrl === t.imageUrl &&
          p.speeds === t.speeds && p.speed === t.speed && p.speedKind === t.speedKind;
      })) return;
      previous = new Map(tokens.map((t) => [t.id, t]));
      const permitted = tokens.filter(allowed);
      ids = [...new Set(permitted.filter(ownSheet).map((t) => t.characterSheetId))].sort();
      if (embeddedSheet && !ids.includes(embeddedSheet)) ids.push(embeddedSheet);
      npcs = gm ? permitted.filter((t) => t.resource?.kind === "npc").map((t) => t.resource.entityId).sort() : [];
      // Una delegación permite actuar, no consultar fichas ajenas ni las notas de Mundo.
      delegated = gm ? [] : permitted.filter(t => !ownSheet(t) && (t.characterSheetId || t.resource?.kind === "npc"))
        .map(t => t.id).sort();
      const next = JSON.stringify([ids, npcs, delegated]);
      if (signature !== next) {
        signature = next;
        if (channel) void db.removeChannel(channel);
        channel = null;
        if (ids.length) {
          channel = db.channel("map-sheets:" + opening.encounterId)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "character_sheets",
              filter: "id=in.(" + ids.join(",") + ")" }, refresh)
            .subscribe((status) => { if (status === "SUBSCRIBED") void refresh(); });
        }
        void refresh();
      }
      onChange();
    }
    const unsubscribe = view?.store.subscribe((s, prev) => {
      if (s.tokens !== prev?.tokens) update();
      else if (s.grid !== prev?.grid) onChange();
    });
    update();
    global.addEventListener("focus", refresh);
    const mySheet = () => embeddedSheet || ids.find(s => scene.ownsSheet(s));
    return {
      pingName() {
        if (gm) return "Narrador";
        const id = mySheet();
        const token = id && Object.values(getTokens()).find(t => t.characterSheetId === id);
        return sheets.get(id)?.name?.trim() || token?.name || "Jugador";
      },
      centerCharacter(previewSheet) {
        const id = gm ? previewSheet : mySheet();
        return !!id && Object.values(getTokens()).some(t =>
          t.characterSheetId === id && !t.hidden && view.centerToken(t.id));
      },
      syncControl(data) {
        if (gm || !scene.setControl) return;
        const instances = data?.instances || [];
        const active = instances.find(i => i.id === data?.activeInstanceId);
        const actor = active?.extraActionSourceInstanceId
          ? instances.find(i => i.id === active.extraActionSourceInstanceId) : active;
        // Sin datos o sin token para el turno actual, esperar al próximo aviso.
        const turnToken = data && data.activeInstanceId == null ? null : actor?.mapTokenId ?? undefined;
        const ids = global.ABNShared.mapEncounters.controlledFollowers(instances, id => scene.ownsSheet(id));
        const controlled = instances.filter(i => ids.has(i.id) && i.mapTokenId).map(i => i.mapTokenId);
        if (scene.setControl(controlled, turnToken)) update(true);
      },
      async changeHealth(item, type, delta) {
        const { data, error } = await db.rpc("change_map_health", {
          p_encounter_id: opening.encounterId, p_token_id: item.token.id,
          p_type: type, p_delta: delta, p_expected: item.profile.wounds,
        });
        if (disposed) return;
        const token = getTokens()[item.token.id];
        if (token?.resource?.kind === "archetype") {
          // También se recibe por Realtime, pero la próxima acción puede ser inmediata.
          if (!error && token.resource === item.token.resource) {
            const health = item.profile.remaining - delta;
            view.store.getState().putToken({ ...token, resource: { ...token.resource, wounds: data, health } });
          }
        } else await refresh();
        if (error) throw error;
      },
      get(row, preview) {
        const token = getTokens()[row.mapTokenId || row.id];
        const canRead = !preview && (gm || (token && allowed(token)));
        const sheet = sheets.get(row.characterSheetId);
        const npc = entities.get(token?.resource?.entityId);
        const ready = row.isPC ? !!sheet : token?.resource?.kind !== "npc" || !!npc;
        const delegatedPowers = canRead && !ready ? (powers[token.id] || [])
          .map(id => global.AEEncounterPowers.getPowerById(id)).filter(Boolean) : [];
        return { token, canRead, delegatedPowers, profile: canRead && ready ? describe(token, row, sheet, npc) : null };
      },
      stop() {
        disposed = true;
        unsubscribe?.();
        global.removeEventListener("focus", refresh);
        if (channel) void db.removeChannel(channel);
      },
    };
  }
  ns.participants = { watch, describe };
})(window);
