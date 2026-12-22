// supabase.js
const PROD_SUPABASE_URL = "https://queitmvjucbjoeodsgqk.supabase.co";
const PROD_SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1ZWl0bXZqdWNiam9lb2RzZ3FrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4Mzc2MjksImV4cCI6MjA2NzQxMzYyOX0.j_bBFPDCdyjEUNXRfFQPTbJoAPsrp9hOu5MW0PR3VRg";

// Solo en localhost: si localStorage tiene "abnLocalSupabase" = {"url","key"}, la app usa
// esa base (la copia local de `supabase start`) en vez de producción. Sirve para probar
// migraciones antes de aplicarlas. Se apaga borrando la clave.
function abnLocalSupabaseOverride() {
  if (!/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return null;
  try {
    const cfg = JSON.parse(window.localStorage.getItem("abnLocalSupabase") || "null");
    if (cfg && typeof cfg.url === "string" && typeof cfg.key === "string") return cfg;
  } catch (_) {}
  return null;
}
const ABN_LOCAL_SUPABASE = abnLocalSupabaseOverride();
const SUPABASE_URL = ABN_LOCAL_SUPABASE ? ABN_LOCAL_SUPABASE.url : PROD_SUPABASE_URL;
const SUPABASE_KEY = ABN_LOCAL_SUPABASE ? ABN_LOCAL_SUPABASE.key : PROD_SUPABASE_KEY;
if (ABN_LOCAL_SUPABASE) console.warn("[ABN] Usando la base local:", SUPABASE_URL);
window.ABN_SUPABASE_URL = SUPABASE_URL;
window.supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Las pestañas de prueba siguen a la cuenta activa, incluso al cambiar de sesión.
if (ABN_LOCAL_SUPABASE && document.title.startsWith("[Local] ")) {
  const appTitle = document.title.slice("[Local] ".length);
  window.supabase.auth.onAuthStateChange((_event, session) => {
    const name = String(session?.user?.user_metadata?.full_name || "").trim();
    const label = name === "Narrador Mundo" ? "Narrador" : name;
    document.title = `[${label && !label.includes("@") ? label : "Local"}] ${appTitle}`;
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Session helper with short retry window to avoid auth hydration races on first route load.
 * Returns the same shape as `supabase.auth.getSession()`.
 */
window.abnGetSession = async function abnGetSession(options = {}) {
  const retries = Number.isFinite(options.retries) ? options.retries : 2;
  const delayMs = Number.isFinite(options.delayMs) ? options.delayMs : 120;

  let lastResponse = { data: { session: null }, error: null };
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const response = await supabase.auth.getSession();
    lastResponse = response || lastResponse;
    if (response?.data?.session) return response;
    if (attempt < retries) await sleep(delayMs);
  }
  return lastResponse;
};

window.abnGetCurrentUser = async function abnGetCurrentUser(options = {}) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (user || error) return { user: user || null, error: error || null };

  const {
    data: { session },
  } = await window.abnGetSession(options);
  return { user: session?.user || null, error: null };
};

/**
 * Escape HTML special characters to prevent XSS when inserting into innerHTML.
 * @param {*} str — any value (coerced to string)
 * @returns {string} safe HTML string
 */
window.escapeHtml = function escapeHtml(str) {
  const s = String(str ?? "");
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const ABN_PENDING_ROUTE_KEY = "abn_pending_route";

window.abnSetPendingRoute = function abnSetPendingRoute(hash) {
  const normalized = String(hash || "").replace(/^#/, "").trim();
  if (!normalized) return;
  sessionStorage.setItem(ABN_PENDING_ROUTE_KEY, normalized);
};

window.abnGetPendingRoute = function abnGetPendingRoute() {
  return sessionStorage.getItem(ABN_PENDING_ROUTE_KEY) || "";
};

window.abnConsumePendingRoute = function abnConsumePendingRoute() {
  const value = window.abnGetPendingRoute();
  if (value) {
    sessionStorage.removeItem(ABN_PENDING_ROUTE_KEY);
  }
  return value;
};

window.abnClearPendingRoute = function abnClearPendingRoute() {
  sessionStorage.removeItem(ABN_PENDING_ROUTE_KEY);
};

function renderWikilinks(rawText) {
  return String(rawText || "").replace(
    /\[\[([^|\]]+?)(?:\|([^\]]+?))?\]\]/g,
    (_match, target, alias) => {
      const label = String(alias || target || "").trim();
      if (!label) return "";
      return `<strong class="doc-wikilink">${window.escapeHtml(label)}</strong>`;
    },
  );
}

function normalizeMarkdownImageWidth(rawWidth) {
  const numeric = Number.parseInt(String(rawWidth || "").trim(), 10);
  if (!Number.isFinite(numeric)) return null;
  return Math.min(1200, Math.max(40, numeric));
}

function renderMarkdownImageHtml(src, alt, width) {
  const imageSrc = String(src || "").trim();
  if (!imageSrc) return "";
  const safeAlt = String(alt || "").trim();
  const normalizedWidth = normalizeMarkdownImageWidth(width);
  const widthAttr = normalizedWidth ? ` width="${normalizedWidth}"` : "";
  return `<img class="doc-inline-image" src="${window.escapeHtml(imageSrc)}" alt="${window.escapeHtml(safeAlt)}"${widthAttr}>`;
}

function isSafeLinkUrl(url) {
  const raw = String(url || "").trim();
  return /^https?:\/\//i.test(raw);
}

function renderLinkedImageHtml(href, imageSrc, width) {
  const imageHtml = renderMarkdownImageHtml(imageSrc, "", width);
  if (!imageHtml) return "";
  const safeHref = String(href || "").trim();
  if (!isSafeLinkUrl(safeHref)) return imageHtml;
  return `<a class="doc-inline-image-link" href="${window.escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${imageHtml}</a>`;
}

function extractBbImageWidth(rawAttrs) {
  const attrs = String(rawAttrs || "").trim();
  if (!attrs) return null;
  const directWidth = attrs.match(/^=\s*(\d{1,4})(?:x\d{1,4})?$/i);
  if (directWidth) return directWidth[1];
  const namedWidth = attrs.match(/\bwidth\s*=\s*["']?(\d{1,4})["']?/i);
  return namedWidth ? namedWidth[1] : null;
}

function renderBbCodeImages(rawText) {
  return String(rawText || "")
    .replace(
      /\[url=([^\]\n]+)\]\s*\[img([^\]\n]*)\]([\s\S]*?)\[\/img\]\s*\[\/url\]/gi,
      (_match, href, attrs, imageSrc) =>
        renderLinkedImageHtml(href, imageSrc, extractBbImageWidth(attrs)),
    )
    .replace(/\[img([^\]\n]*)\]([\s\S]*?)\[\/img\]/gi, (_match, attrs, imageSrc) =>
      renderMarkdownImageHtml(imageSrc, "", extractBbImageWidth(attrs)),
    );
}

function renderSizedMarkdownImages(rawText) {
  return String(rawText || "")
    .replace(/!\[\[([^|\]\n]+?)(?:\|(\d{1,4}))?\]\]/g, (_match, src, width) =>
      renderMarkdownImageHtml(src, "", width),
    )
    .replace(/!\[([^\]\n|]*?)\|(\d{1,4})\]\(([^)\n]+?)\)/g, (_match, alt, width, src) =>
      renderMarkdownImageHtml(src, alt, width),
    )
    .replace(/!\[([^\]\n]*?)\]\(([^)\n]+?)\|(\d{1,4})\)/g, (_match, alt, src, width) =>
      renderMarkdownImageHtml(src, alt, width),
    );
}

function formatMarkdownHtml(html) {
  const source = String(html || "");
  if (!source || typeof document === "undefined") return source;

  const template = document.createElement("template");
  template.innerHTML = source;
  window.ABNShared?.formatMarkdownBlocks?.(template.content);
  template.content.querySelectorAll("img.doc-inline-image[width]").forEach((image) => {
    const normalizedWidth = normalizeMarkdownImageWidth(image.getAttribute("width"));
    if (!normalizedWidth) return;
    image.style.width = `${normalizedWidth}px`;
    image.style.maxWidth = "100%";
    image.style.height = "auto";
  });
  return template.innerHTML;
}

/**
 * Render markdown to safe HTML using marked + DOMPurify.
 * Falls back to escaped HTML if libraries aren't loaded.
 * @param {string} raw — raw markdown string
 * @param {object} [opts] — options passed to marked.parse
 * @returns {string} sanitized HTML
 */
/**
 * Validate a password meets Supabase requirements: min 6 chars, letters + digits.
 * @param {string} pw — password to validate
 * @returns {{ ok: boolean, msg: string }}
 */
window.validatePassword = function validatePassword(pw) {
  if (!pw || pw.length < 6) {
    return { ok: false, msg: "La contraseña debe tener al menos 6 caracteres." };
  }
  if (!/[a-zA-Z]/.test(pw)) {
    return { ok: false, msg: "La contraseña debe incluir al menos una letra." };
  }
  if (!/\d/.test(pw)) {
    return { ok: false, msg: "La contraseña debe incluir al menos un número." };
  }
  return { ok: true, msg: "" };
};

window.renderMarkdown = function renderMarkdown(raw, opts) {
  const text = renderWikilinks(renderSizedMarkdownImages(renderBbCodeImages(raw || "")));
  if (typeof marked !== "undefined" && typeof DOMPurify !== "undefined") {
    const html = DOMPurify.sanitize(marked.parse(text, { breaks: true, ...opts }));
    return formatMarkdownHtml(html);
  }
  if (typeof marked !== "undefined") {
    // marked available but no DOMPurify — escape the result as fallback
    return escapeHtml(marked.parse(text, { breaks: true, ...opts }));
  }
  return escapeHtml(text).replace(/\n/g, "<br>");
};
