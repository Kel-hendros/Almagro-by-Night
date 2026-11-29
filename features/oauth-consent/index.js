(function initOAuthConsentFeature(global) {
  const ns = (global.ABNOAuthConsent = global.ABNOAuthConsent || {});

  async function loadOAuthConsent() {
    if (!ns.controller?.initPage) return;
    await ns.controller.initPage();
  }

  global.loadOAuthConsent = loadOAuthConsent;
  loadOAuthConsent();
})(window);
