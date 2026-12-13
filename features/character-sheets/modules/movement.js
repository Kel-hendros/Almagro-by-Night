// Cuánto se mueve el personaje por turno, en metros (V20): depende de su Destreza y de qué tan
// herido está. Se guarda con la ficha (`movement.speeds`), y de ahí lo lee el mapa de encuentros:
// la regla vive acá y en ningún otro lado.
(function initABNSheetMovement(global) {
  /** Lo que camina cualquiera en un turno. */
  const WALK = 7;
  /** Lo que cojea un Malherido y lo que se arrastra un Tullido. */
  const HOBBLE = 3;
  const CRAWL = 1;

  /** Los niveles de salud, en el orden de los casilleros de la ficha. */
  const LEVEL = { lesionado: 2, herido: 3, malherido: 4, tullido: 5, incapacitado: 6 };

  /**
   * Las velocidades de un personaje con esa Destreza cuyo peor nivel de salud marcado es `level`
   * (-1 sin daño, 0 Magullado … 6 Incapacitado). La primera es con la que se mueve si no elige otra.
   */
  function speedsFor(dexterity, level) {
    const dex = Math.max(0, Number(dexterity) || 0);
    const jog = 12 + dex;
    const run = 20 + 3 * dex;
    if (level >= LEVEL.incapacitado) return [];
    if (level === LEVEL.tullido) return [{ name: "Arrastrarse", speed: CRAWL }];
    if (level === LEVEL.malherido) return [{ name: "Cojear", speed: HOBBLE }];
    // Herido: no puede correr.
    if (level === LEVEL.herido) return [{ name: "Caminar", speed: WALK }, { name: "Trotar", speed: jog }];
    // Lesionado: nada pasa de la mitad de su velocidad máxima.
    const most = level === LEVEL.lesionado ? Math.floor(run / 2) : Infinity;
    return [
      { name: "Caminar", speed: Math.min(WALK, most) },
      { name: "Trotar", speed: Math.min(jog, most) },
      { name: "Correr", speed: Math.min(run, most) },
    ];
  }

  const numberOf = (id) => parseInt(document.getElementById(id)?.value, 10) || 0;

  /** El peor nivel de salud con daño marcado; -1 sin daño. */
  function worstHealthLevel() {
    let worst = -1;
    document.querySelectorAll(".square").forEach((square, index) => {
      if ((Number(square.nextElementSibling?.value) || 0) > 0) worst = index;
    });
    return worst;
  }

  /** Lo que se guarda con la ficha: las velocidades de ahora, con la Destreza aumentada si lo está. */
  function getMovementData() {
    return { speeds: speedsFor(numberOf("destreza-value") + numberOf("tempDestreza"), worstHealthLevel()) };
  }

  // V20, págs. 258, 274 y 282. Desde Herido solo queda el desplazamiento
  // reducido. En la mesa estas distancias sirven de aviso, nunca de bloqueo.
  function combatRange(dexterity, level) {
    if (level >= LEVEL.herido) return { free: 0, max: speedsFor(dexterity, level)[0]?.speed ?? 0 };
    const max = speedsFor(dexterity, level).find(s => s.name === "Correr").speed;
    return { free: max / 2, max };
  }

  global.ABNSheetMovement = { speedsFor, getMovementData, combatRange };
})(window);
