/**
 * Soundtrack presets - plain Strudel code strings.
 * Each entry is { id, name, kind: "general" | "capa", code }.
 * `code` is a function body (it must `return` a Pattern) that reads the
 * variable `tension` (0..1). The engine injects `const tension = <n>;` and
 * evaluates all of it with Strudel's REPL evaluate (double quotes = mini
 * notation), so the same shape can later be stored in the database.
 * General pieces may call setcps(). Samples (bd, sd, hh...) come from the
 * dirt-samples bank loaded by the engine.
 */
(function initSoundtrackPresets(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var PIECES = [
    {
      id: "eliseo",
      name: "Eliseo",
      kind: "general",
      code: [
        "setcps(0.22 + 0.1 * tension);",
        'const chords = tension > 0.5',
        '  ? "<[c3,e3,g3,b3,f#4] [a2,c3,e3,g3,d#4] [f2,a2,c3,e3,b3] [g2,b2,d3,f3,c#4]>"',
        '  : "<[c3,e3,g3,b3] [a2,c3,e3,g3] [f2,a2,c3,e3] [g2,b2,d3,f3]>";',
        "return stack(",
        '  note(chords).s("sawtooth").lpf(sine.range(300, 700 + 3500 * tension).slow(8))',
        "    .attack(1.2).release(2.5).room(.9).size(.9).gain(.3),",
        '  note("<e4 g4 b4 a4 d5 c5>*2").s("triangle").delay(.5).delaytime(.375).room(.8)',
        "    .degradeBy(0.7 - 0.5 * tension).gain(.18)",
        ");",
      ].join("\n"),
    },
    {
      id: "misterio",
      name: "Investigacion / Misterio",
      kind: "general",
      code: [
        "setcps(0.2 + 0.08 * tension);",
        "return stack(",
        '  note("<c1 c1 db1 c1>").s("sawtooth").lpf(100 + 700 * tension)',
        "    .attack(2).release(3).room(.8).gain(.45),",
        '  note("<e4 ~ bb3 ~ [g4 ab4] ~ f#3 ~>").s("sine").delay(.6).delaytime(.4).room(.9)',
        "    .degradeBy(0.6 - 0.4 * tension).gain(.25),",
        '  s("pink").lpf(400 + 2500 * tension).gain(0.04 + 0.1 * tension)',
        ");",
      ].join("\n"),
    },
    {
      id: "combate",
      name: "Combate",
      kind: "general",
      code: [
        "setcps(0.5 + 0.25 * tension);",
        "return stack(",
        '  s("bd*2 [~ bd] bd ~").gain(.8),',
        '  s("~ sd").gain(0.6 + 0.2 * tension),',
        '  s("hh*8").gain(0.25 + 0.3 * tension).degradeBy(0.6 - 0.5 * tension),',
        '  note("<c2 c2 eb2 c2>*4").s("sawtooth").lpf(250 + 1800 * tension)',
        "    .gain(.35).decay(.2).sustain(.2)",
        ");",
      ].join("\n"),
    },
  ];

  var LAYERS = [
    {
      id: "susurros",
      name: "Susurros",
      kind: "capa",
      code: [
        'return s("pink*8").hpf(3500).lpf(9000).attack(.03).release(.4)',
        "  .degradeBy(0.65 - 0.3 * tension).pan(rand).gain(0.12 + 0.2 * tension).slow(2);",
      ].join("\n"),
    },
    {
      id: "latidos",
      name: "Latidos",
      kind: "capa",
      code: [
        'return note("[c1 c1] ~ ~ ~").s("sine").decay(.15).sustain(0).lpf(140)',
        "  .fast(1 + 1.5 * tension).gain(.9);",
      ].join("\n"),
    },
  ];

  function getPiece(id) {
    for (var i = 0; i < PIECES.length; i++) if (PIECES[i].id === id) return PIECES[i];
    return null;
  }

  function getLayer(id) {
    for (var i = 0; i < LAYERS.length; i++) if (LAYERS[i].id === id) return LAYERS[i];
    return null;
  }

  function clamp01(t) {
    t = Number(t);
    if (!isFinite(t)) return 0;
    return Math.max(0, Math.min(1, t));
  }

  /**
   * Build the full program for a state { preset, tension, layer }, or null.
   * `tension` is injected as a const; general and personal layer bodies run in
   * their own function scope and are combined in a single stack().
   */
  function buildCode(state) {
    var piece = getPiece(state && state.preset);
    if (!piece) return null;
    var layer = state.layer ? getLayer(state.layer) : null;
    var t = clamp01(state.tension).toFixed(3);
    var out =
      "const tension = " + t + ";\n" +
      "const general = (() => {\n" + piece.code + "\n})();\n";
    if (layer) {
      out +=
        "const personal = (() => {\n" + layer.code + "\n})();\n" +
        "stack(general, personal)";
    } else {
      out += "general";
    }
    return out;
  }

  ns.presets = {
    PIECES: PIECES,
    LAYERS: LAYERS,
    getPiece: getPiece,
    getLayer: getLayer,
    buildCode: buildCode,
  };
})(window);
