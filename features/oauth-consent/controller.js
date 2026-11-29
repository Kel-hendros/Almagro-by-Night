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
    Object.values(buttons).forEach((btn) => btn && (btn.disabled = true));
    const { data, error } =
      decision === "approve"
        ? await api.approveAuthorization(authorizationId)
        : await api.denyAuthorization(authorizationId);

    if (error || !data?.redirect_url) {
      view().renderMessage(
        `No se pudo completar la solicitud: ${error?.message || "respuesta inválida"}.`,
        { isError: true },
      );
      return;
    }
    global.location.href = data.redirect_url;
  }

  async function initPage() {
    const authorizationId = readAuthorizationId();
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
        "Esta versión de la librería de Supabase no soporta autorizaciones OAuth. Recargá la página.",
        { isError: true },
      );
      return;
    }

    const { data, error } = await global.supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (error || !data) {
      view().renderMessage(
        `La solicitud no es válida o ya venció: ${error?.message || "sin datos"}.`,
        { isError: true },
      );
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
        scopes,
        onApprove: () => submitDecision(authorizationId, "approve", buttons),
        onDeny: () => submitDecision(authorizationId, "deny", buttons),
      }),
    );
  }

  ns.controller = { initPage };
})(window);
