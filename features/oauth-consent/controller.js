(function initOAuthConsentController(global) {
  const ns = (global.ABNOAuthConsent = global.ABNOAuthConsent || {});
  const view = () => ns.view;

  /**
   * Supabase Auth redirige a (Site URL + ruta) con ?authorization_id=...
   * Según cómo quede armada la URL, el parámetro puede venir en el hash o en location.search.
   */
  function readAuthorizationId() {
    const hash = global.location.hash.slice(1);
    const hashQuery = hash.includes("?") ? hash.split("?")[1] : "";
    return (
      new URLSearchParams(hashQuery).get("authorization_id") ||
      new URLSearchParams(global.location.search).get("authorization_id") ||
      ""
    );
  }

  async function submitDecision(authorizationId, decision, buttons) {
    const api = global.supabase.auth.oauth;
    const setDisabled = (value) => Object.values(buttons).forEach((btn) => btn && (btn.disabled = value));
    setDisabled(true);
    view().clearError();
    try {
      const { data, error } =
        decision === "approve"
          ? await api.approveAuthorization(authorizationId)
          : await api.denyAuthorization(authorizationId);
      if (error || !data?.redirect_url) throw error || new Error("respuesta inválida");
      global.location.href = data.redirect_url;
    } catch (err) {
      console.error("oauth-consent: error al enviar la decisión", err);
      view().showError("No se pudo completar la solicitud. Probá de nuevo.");
      setDisabled(false);
    }
  }

  async function initPage() {
    const authorizationId = readAuthorizationId();
    if (global.top !== global.self) {
      view().renderMessage("Esta pantalla no puede mostrarse dentro de otra página.", { isError: true });
      return;
    }

    if (!authorizationId) {
      view().renderMessage("Falta el identificador de la solicitud (authorization_id).", {
        isError: true,
      });
      return;
    }

    const {
      data: { session },
    } = await global.abnGetSession();
    if (!session) {
      // El router normalmente ya redirige antes de llegar acá; esto cubre el caso residual.
      global.abnSetPendingRoute?.(`oauth-consent?authorization_id=${encodeURIComponent(authorizationId)}`);
      global.location.hash = "welcome";
      return;
    }

    if (!global.supabase?.auth?.oauth?.getAuthorizationDetails) {
      view().renderMessage(
        "Esta versión de la aplicación no soporta autorizaciones. Recargá la página.",
        { isError: true },
      );
      return;
    }

    let data;
    try {
      const result = await global.supabase.auth.oauth.getAuthorizationDetails(authorizationId);
      if (result.error || !result.data) throw result.error || new Error("sin datos");
      data = result.data;
    } catch (err) {
      console.error("oauth-consent: error al leer la solicitud", err);
      view().renderMessage("La solicitud no es válida o ya venció.", { isError: true });
      return;
    }

    // Si el usuario ya había autorizado a este cliente, Auth devuelve solo la redirección.
    if (!("authorization_id" in data)) {
      if (data.redirect_url) global.location.href = data.redirect_url;
      return;
    }

    const scopes = String(data.scope || "")
      .split(" ")
      .map((s) => s.trim())
      .filter(Boolean);

    const buttons = {};
    Object.assign(
      buttons,
      view().renderRequest({
        clientName: data.client?.name || "Aplicación desconocida",
        redirectUri: data.redirect_uri || "",
        email: session.user?.email || "",
        scopes,
        onApprove: () => submitDecision(authorizationId, "approve", buttons),
        onDeny: () => submitDecision(authorizationId, "deny", buttons),
      }),
    );
  }

  ns.controller = { initPage };
})(window);
