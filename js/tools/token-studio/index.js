// The router replaces the fragment on every visit, even when modules are cached.
(() => {
  const root = document.querySelector(".token-studio");
  if (!root) return;
  import("./controller.js")
    .then(({ mount }) => {
      if (root.isConnected) mount(root);
    })
    .catch(() => {
      root.querySelector('[data-ts="status"]').textContent = "No se pudo abrir el taller. Volvé a intentar.";
    });
})();
