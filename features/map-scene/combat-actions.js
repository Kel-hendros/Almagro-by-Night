// Las tiradas del narrador y las correcciones de salud son operaciones independientes.
(function initCombatActions(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const types = ["Contundente", "Letal", "Agravado"];

  ns.combatActions = function ({ opening, element, notify, participants, allowed, redraw }) {
    let draft = null, saving = false;
    const reset = () => { draft = null; };

    async function resist(item, onlyFortitude) {
      const { stamina, fortitude } = item.profile;
      const totalPool = onlyFortitude ? fortitude : stamina + fortitude;
      if (!allowed() || saving || totalPool <= 0) return;
      const difficulty = 6;
      const roll = await global.ABNSheetDiceSystem.rollPool(totalPool, difficulty);
      if (!allowed()) return;
      const pool1 = onlyFortitude ? "Fortaleza" : "Resistencia";
      const pool2 = !onlyFortitude && fortitude ? "Fortaleza" : "";
      const metadata = {
        ...roll, id: global.crypto.randomUUID(), timestamp: Date.now(), rollType: "dice",
        characterName: item.token.name || item.name, avatarUrl: item.token.imageUrl || null,
        rollName: [pool1, pool2].filter(Boolean).join(" + "),
        pool1, pool2, pool1Size: onlyFortitude ? fortitude : stamina, pool2Size: pool2 ? fortitude : 0,
        totalPool, difficulty,
      };
      global.ABNRollNotifications.notify(metadata);
      if (!item.concealed && opening.scene.scene.status === "in_game") {
        void global.ABNNotifications.controller.pushNotification({
          chronicleId: opening.scene.scene.chronicleId, type: "dice_roll", icon: "dices",
          title: metadata.characterName + " — " + metadata.rollName, body: roll.result,
          metadata, visibility: "all",
        });
      }
      reset();
      redraw(item.id);
    }

    async function apply(item, change) {
      if (!allowed() || saving || draft !== change) return;
      saving = true;
      const delta = change.mode === "heal" ? -change.amount : change.amount;
      redraw(item.id);
      try {
        await participants.changeHealth(item, change.type, delta);
        if (allowed()) {
          const label = delta > 0 ? "Daño aplicado" : "Curación";
          notify(item.name + " · " + label + " · " + Math.abs(delta) + " " + types[change.type - 1].toLowerCase());
        }
      } catch (error) {
        if (allowed()) notify(error.code === "40001" ? "Cambió la salud. Revisá las heridas y volvé a intentar." :
          "No se pudo guardar el cambio de salud.", true);
      } finally {
        saving = false;
        if (draft === change) reset();
        redraw(item.id);
      }
    }

    function append(item, box, add) {
      const p = item.profile;
      if (!p || !(item.isPC || ["npc", "archetype"].includes(item.token.resource?.kind))) return;
      const current = draft?.id === item.id ? draft : null;
      const healing = current?.mode === "heal";
      const pool = p.stamina + p.fortitude;
      const toggle = (mode) => {
        if (saving) return;
        draft = current?.mode === mode ? null : {
          id: item.id, mode, amount: 1, type: mode === "heal" ? p.wounds.findIndex(Boolean) + 1 : 2,
        };
        redraw(item.id);
      };
      function choice(mode, icon, label, disabled) {
        const button = add(icon, label, () => toggle(mode));
        button.disabled = saving || disabled;
        button.setAttribute("aria-expanded", String(current?.mode === mode));
        return button;
      }
      if (!item.isPC) {
        if (p.fortitude > 0) choice("resist", "shield", "Resistir", false);
        else {
          const subtitle = pool ? "Resistencia · " + pool + "d10 · Dificultad 6" : "Sin dados de Resistencia";
          const roll = add("shield", "Resistir", () => resist(item, false), subtitle);
          roll.disabled = saving || !pool;
        }
      }
      choice("damage", "heart-crack", "Aplicar daño", p.remaining <= 0);
      choice("heal", "heart-pulse", "Curar", p.remaining >= p.max);
      if (!current) return;

      const panel = element("div", "turn-adjust");
      box.append(panel);
      function button(text, run, title) {
        const b = element("button", "btn btn--secondary btn--sm", text);
        b.type = "button";
        if (title) b.setAttribute("aria-label", title);
        b.onclick = () => { if (allowed() && !saving) run(); };
        return b;
      }
      if (current.mode === "resist") {
        panel.append(element("span", "", "Resistir · Dificultad 6"),
          button("Resistencia + Fortaleza · " + pool + "d10", () => resist(item, false)),
          button("Solo Fortaleza · " + p.fortitude + "d10", () => resist(item, true)));
        return;
      }
      const select = element("select", "turn-damage-type");
      select.setAttribute("aria-label", "Tipo de daño");
      for (const [i, label] of types.entries()) {
        const option = element("option", "", label + " (" + p.wounds[i] + ")");
        option.value = String(i + 1);
        option.disabled = healing && !p.wounds[i];
        select.append(option);
      }
      if (healing && !p.wounds[current.type - 1]) current.type = p.wounds.findIndex(Boolean) + 1;
      select.value = String(current.type);
      const controls = element("div", "turn-quantity");
      const minus = button("−", () => adjust(-1), "Restar uno");
      const plus = button("+", () => adjust(1), "Sumar uno");
      const amount = element("output", "");
      amount.setAttribute("aria-label", "Cantidad");
      const submit = button(saving ? "Guardando…" : healing ? "Curar" : "Aplicar", () => apply(item, current));
      submit.className = "btn btn--primary btn--sm";
      function adjust(step) {
        const limit = healing ? p.wounds[current.type - 1] || 0 : p.remaining;
        current.amount = Math.min(limit, Math.max(1, current.amount + step));
        amount.textContent = String(current.amount);
        minus.disabled = current.amount <= 1 || saving;
        plus.disabled = current.amount >= limit || saving;
        submit.disabled = !limit || saving;
        select.disabled = saving;
      }
      select.onchange = () => { current.type = Number(select.value); adjust(0); };
      adjust(0);
      controls.append(minus, amount, plus, submit);
      panel.append(select, controls);
    }
    return { append, reset };
  };
})(window);
