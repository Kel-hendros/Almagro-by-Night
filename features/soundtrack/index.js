/**
 * Soundtrack - Bootstrap
 * Global feature, no route. Connected/disconnected from router.js.
 * Audio is generated locally with Strudel (AGPL-3.0, codeberg.org/uzu/strudel);
 * only the score code travels (Supabase tables + Realtime, RLS-protected).
 */
(function initSoundtrackFeature(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  document.addEventListener("click", function (e) {
    var toggle = e.target.closest("#soundtrack-toggle");
    if (toggle) {
      e.preventDefault();
      if (ns.sidebarPlayer) ns.sidebarPlayer.togglePopover();
    }
  });
})(window);
