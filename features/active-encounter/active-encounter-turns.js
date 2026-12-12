(function initActiveEncounterTurnsModule(global) {
  function calculateInitiative(data) {
    let dex = 0;
    let wits = 0;

    if (data && data.groups && data.groups.length > 0) {
      const findVal = (name) => {
        for (const g of data.groups) {
          const f = g.fields.find((field) => field.name === name);
          if (f) return f.value;
        }
        return 0;
      };
      dex = parseInt(findVal("Destreza"), 10) || 0;
      wits = parseInt(findVal("Astucia"), 10) || 0;
    } else if (data && data.stats) {
      dex = parseInt(data.stats["Destreza"], 10) || 0;
      wits = parseInt(data.stats["Astucia"], 10) || 0;
    }

    return dex + wits + 1 + Math.floor(Math.random() * 10);
  }

  function isInstanceDown(inst) {
    if (!inst) return false;

    if (
      inst.status === "dead" ||
      inst.status === "incapacitated" ||
      (parseInt(inst.health, 10) || 0) <= 0
    ) {
      return true;
    }

    if (inst.isPC && Array.isArray(inst.pcHealth) && inst.pcHealth.length > 0) {
      return inst.pcHealth.every((val) => (parseInt(val, 10) || 0) > 0);
    }

    return false;
  }

  function shouldSkipTurn(inst) {
    // La visibilidad sólo controla lo que ven los jugadores.
    if (!inst || inst.canAct === false) return true;
    return isInstanceDown(inst);
  }

  function ensureActiveInstance(encounterData) {
    const d = encounterData;
    if (!d || !Array.isArray(d.instances) || d.instances.length === 0) {
      if (d) d.activeInstanceId = null;
      return;
    }

    const current = d.instances.find((i) => i.id === d.activeInstanceId);
    if (current && !shouldSkipTurn(current)) return;

    const alive = d.instances.filter((i) => !shouldSkipTurn(i));
    if (alive.length > 0) {
      const sortedAlive = [...alive].sort(
        (a, b) => (b.initiative || 0) - (a.initiative || 0),
      );
      d.activeInstanceId = sortedAlive[0].id;
      return;
    }

    d.activeInstanceId = null;
  }

  function rerollAllInitiatives(encounterData) {
    const d = encounterData;
    if (!d || !Array.isArray(d.instances) || d.instances.length === 0) {
      return false;
    }

    d.instances.forEach((inst) => {
      inst.initiative = calculateInitiative({
        groups: inst.groups,
        stats: inst.stats,
      });
    });

    const sorted = [...d.instances].sort(
      (a, b) => (b.initiative || 0) - (a.initiative || 0),
    );
    d.activeInstanceId = sorted[0].id;
    d.round = 1;
    return true;
  }

  function nextTurn(encounterData) {
    const d = encounterData;
    if (!d || !Array.isArray(d.instances) || d.instances.length === 0) {
      return false;
    }

    const alive = d.instances.filter((i) => !shouldSkipTurn(i));
    if (alive.length === 0) {
      d.activeInstanceId = null;
      return true;
    }

    // Una tirada posterior no desplaza las acciones de Celeridad del final de la ronda.
    const allSorted = [...d.instances].sort(
      (a, b) => Number(!!a.isExtraAction) - Number(!!b.isExtraAction) || (b.initiative || 0) - (a.initiative || 0),
    );

    const currId = d.activeInstanceId;
    const currIdx = currId
      ? allSorted.findIndex((i) => i.id === currId)
      : -1;
    const len = allSorted.length;
    let wrapped = false;

    for (let step = 1; step <= len; step++) {
      const nextIdx = (currIdx + step) % len;
      if (!wrapped && currIdx >= 0 && nextIdx <= currIdx) {
        wrapped = true;
      }
      const candidate = allSorted[nextIdx];
      if (wrapped && candidate.isExtraAction && (candidate.extraActionRound || 0) <= (d.round || 1)) continue;
      if (!shouldSkipTurn(candidate)) {
        if (wrapped) {
          d.round = (d.round || 1) + 1;
          // Remove expired extra-action instances from previous rounds
          d.instances = d.instances.filter(
            (i) =>
              !i.isExtraAction ||
              (i.extraActionRound || 0) >= d.round,
          );
        }
        d.activeInstanceId = allSorted[nextIdx].id;
        return true;
      }
    }

    d.activeInstanceId = null;
    return true;
  }

  global.AEEncounterTurns = {
    calculateInitiative,
    isInstanceDown,
    shouldSkipTurn,
    ensureActiveInstance,
    rerollAllInitiatives,
    nextTurn,
  };
})(window);
