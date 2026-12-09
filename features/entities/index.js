(function initEntitiesFeature(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  async function loadEntityPage() {
    if (!ns.page?.initPage) return;
    await ns.page.initPage();
  }

  global.loadEntityPage = loadEntityPage;
  loadEntityPage();
})(window);
