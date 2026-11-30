/**
 * Soundtrack icons. One place for the channel iconography so every screen
 * shows the same thing: treble clef = music, burst = effects, quill = yeites.
 * The clef and the burst are not in Lucide, so they are drawn here; the rest
 * are Lucide icons (rendered with lucide.createIcons by whoever inserts them).
 * Everything uses currentColor: colors come from the CSS of each screen.
 */
(function initSoundtrackIcons(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var SVG_OPEN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

  var CUSTOM = {
    clef:
      '<path d="M10 19.2c0 1.3 1 2.3 2.3 2.3.1 0 .2-.1.2-.2V5.5c0-2 1.2-3.5 2.2-3.5s1.3 1.5.8 3.2c-.6 2-2.5 3.6-4.5 5.6' +
      '-1.7 1.7-2.5 3.2-2.5 4.8 0 2.2 1.8 3.9 4 3.9s3.7-1.5 3.7-3.4c0-1.8-1.3-3.1-3-3.1-1.5 0-2.6 1.1-2.6 2.5"></path>',
    burst:
      '<path d="M12 2l2.2 5.6L20 5l-2.6 5.8L23 13l-5.8 1.6L19 21l-5.4-3.4L12 23l-1.6-5.4L5 21l1.8-6.4L1 13l5.6-2.2L4 5l5.8 2.6z"></path>',
  };

  var TYPES = {
    music: { icon: "clef", singular: "música", plural: "Música", list: "Playlist" },
    effect: { icon: "burst", singular: "efecto", plural: "Efectos", list: "Efectos" },
    yeite: { icon: "feather", singular: "yeite", plural: "Yeites", list: "Yeites" },
  };
  var ORDER = ["music", "effect", "yeite"];

  /** Markup for one icon. `name` is a custom icon or a Lucide icon name. */
  function html(name, extraClass) {
    var cls = extraClass ? " " + extraClass : "";
    if (CUSTOM[name]) {
      return '<i class="lucide st-icon' + cls + '" aria-hidden="true">' + SVG_OPEN + CUSTOM[name] + "</svg></i>";
    }
    return '<i data-lucide="' + name + '" class="' + cls.trim() + '" aria-hidden="true"></i>';
  }

  function forType(type, extraClass) {
    return html((TYPES[type] || TYPES.music).icon, extraClass);
  }

  /** Three animated bars: "this is sounding now". */
  function eq(extraClass) {
    return (
      '<span class="abn-eq' + (extraClass ? " " + extraClass : "") +
      '" aria-hidden="true"><span></span><span></span><span></span></span>'
    );
  }

  ns.icons = { html: html, forType: forType, eq: eq, types: TYPES, order: ORDER };
})(window);
