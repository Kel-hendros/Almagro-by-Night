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

  function renderRequest({ clientName, redirectUri, scopes, onApprove, onDeny }) {
    const root = body();
    if (!root) return {};

    const intro = el("p", "oc-intro");
    intro.append(el("strong", "", clientName), " quiere acceder a tu cuenta de Almagro by Night.");

    const details = el("dl", "oc-details");
    details.append(el("dt", "", "Aplicación"), el("dd", "", clientName));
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
        "Podrá ver y hacer en tus crónicas lo que tu rol permite. Podés rechazar si no reconocés esta aplicación.",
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

  ns.view = { renderMessage, renderRequest };
})(window);
