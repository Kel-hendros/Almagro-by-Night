(function initOAuthConsentView(global) {
  const ns = (global.ABNOAuthConsent = global.ABNOAuthConsent || {});

  function body() {
    return document.getElementById("oc-body");
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderMessage(text, { isError = false } = {}) {
    const root = body();
    if (!root) return;
    root.replaceChildren(el("p", isError ? "oc-error" : "muted", text));
  }

  function clearError() {
    document.getElementById("oc-error-msg")?.remove();
  }

  function showError(text) {
    const root = body();
    if (!root) return;
    clearError();
    const msg = el("p", "oc-error", text);
    msg.id = "oc-error-msg";
    root.append(msg);
  }

  function renderRequest({ clientName, redirectUri, email, scopes, onApprove, onDeny }) {
    const root = body();
    if (!root) return {};

    const intro = el("p", "oc-intro");
    intro.append(el("strong", "", clientName), " quiere acceder a tu cuenta de Buenos Aires by Night.");

    const details = el("dl", "oc-details");
    details.append(el("dt", "", "Aplicación"), el("dd", "", clientName));
    if (email) details.append(el("dt", "", "Cuenta"), el("dd", "", email));
    details.append(el("dt", "", "Redirige a"), el("dd", "oc-uri", redirectUri));

    root.replaceChildren(intro, details);

    if (scopes.length) {
      const list = el("ul", "oc-scopes");
      scopes.forEach((scope) => list.append(el("li", "", scope)));
      root.append(el("p", "oc-scopes-label", "Permisos solicitados"), list);
    }

    root.append(
      el(
        "p",
        "muted oc-note",
        "La aplicación que autorices podrá actuar con los mismos permisos que tu cuenta en Buenos Aires by Night. Rechazá si no la reconocés.",
      ),
    );

    const deny = el("button", "btn btn--ghost", "Rechazar");
    deny.type = "button";
    deny.addEventListener("click", onDeny);
    const approve = el("button", "btn btn--primary", "Autorizar");
    approve.type = "button";
    approve.addEventListener("click", onApprove);
    const actions = el("div", "oc-actions");
    actions.append(deny, approve);
    root.append(actions);

    return { approve, deny };
  }

  ns.view = { renderMessage, renderRequest, showError, clearError };
})(window);
