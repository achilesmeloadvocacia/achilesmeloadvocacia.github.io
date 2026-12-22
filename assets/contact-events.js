/* V6: optional, first-party consent controls for the official GA4 stream.
 * No Google script, network measurement or Analytics cookies before opt-in.
 */
(() => {
  "use strict";
  const ID = "G-E02CNZW8HX";
  const CHOICE = "am_analytics_consent_v1";
  const DAY = 86400000;
  const EXPIRES = 180 * DAY;
  const DISABLE = "ga-disable-" + ID;
  const denied = Object.freeze({
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });
  const granted = { ...denied, analytics_storage: "granted" };
  let active = false;
  let tag;
  let decision = null;
  // Never use query strings, fragments, user input, link URLs or contact details.
  const canonical = document.querySelector('link[rel="canonical"]');
  let pageLocation = location.origin + "/";
  try {
    const u = new URL(canonical?.href || pageLocation);
    if (u.origin === location.origin) pageLocation = u.origin + u.pathname;
  } catch (_) {}
  let pageReferrer = "";
  try {
    if (document.referrer) pageReferrer = new URL(document.referrer).origin + "/";
  } catch (_) {}

  window[DISABLE] = true;
  function readChoice() {
    try {
      const value = JSON.parse(localStorage.getItem(CHOICE));
      if (value && (value.choice === "granted" || value.choice === "denied") &&
          Number.isFinite(value.expires) && value.expires > Date.now()) return value.choice;
    } catch (_) {}
    return null;
  }

  function remember(choice) {
    try {
      localStorage.setItem(CHOICE, JSON.stringify({choice, expires: Date.now() + EXPIRES}));
      return true;
    } catch (_) { return false; }
  }

  function removeAnalyticsCookies() {
    try {
      for (const key of document.cookie.split(";").map(p => p.split("=")[0].trim())) {
        if (key === "_ga" || key === "_ga_E02CNZW8HX") {
          document.cookie = key + "=; Max-Age=0; Path=/; SameSite=Lax; Secure";
          document.cookie = key + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; SameSite=Lax; Secure";
        }
      }
    } catch (_) {}
  }

  function start() {
    if (active) return;
    active = true;
    window[DISABLE] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ...denied });
    window.gtag("consent", "update", { ...granted });
    window.gtag("set", {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      ads_data_redaction: true,
      url_passthrough: false,
      page_location: pageLocation,
      page_referrer: pageReferrer,
      page_title: document.title
    });
    window.gtag("js", new Date());
    window.gtag("config", ID, {
      send_page_view: false,
      cookie_domain: "none",
      cookie_expires: 60 * 24 * 60 * 60,
      cookie_update: false
    });
    window.gtag("event", "page_view", { send_to: ID });
    tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    tag.referrerPolicy = "no-referrer";
    document.head.append(tag);
  }

  function stop() {
    const wasActive = active;
    active = false;
    window[DISABLE] = true;
    if (wasActive && typeof window.gtag === "function") {
      window.gtag("consent", "update", { ...denied });
    }
    tag?.remove();
    removeAnalyticsCookies();
    return wasActive;
  }

  // Events are sent only after affirmative consent and only to the official ID.
  document.addEventListener("click", e => {
    if (!active || decision !== "granted") return;
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!a) return;
    const href = (a.getAttribute("href") || "").trim();
    const raw = href.toLowerCase();
    let event = null;
    if (raw.startsWith("tel:") || raw.startsWith("mailto:")) event = "contact_click";
    else {
      try {
        const u = new URL(href, location.href);
        if (u.protocol === "https:" && ["wa.me", "api.whatsapp.com"].includes(u.hostname))
          event = "whatsapp_click";
      } catch (_) {}
    }
    if (event) {
      const placements = ["hero", "header", "sticky", "middle", "end", "footer", "other"];
      const placement = placements.includes(a.dataset.ctaPosition) ? a.dataset.ctaPosition : "other";
      const channel = event === "whatsapp_click" ? "whatsapp" : raw.startsWith("tel:") ? "phone" : "email";
      window.gtag("event", event, { send_to: ID, cta_position: placement, contact_channel: channel });
    }
  }, true);

  // Compact, non-modal consent. The mobile contact bar hides while this choice is open.
  const style = document.createElement("style");
  style.textContent = `
    .am-analytics-panel{position:relative;width:100%;max-width:640px;margin:14px 0;padding:18px;color:#25313B;background:#FAF8F3;border:1px solid #D9DFE3;border-radius:14px;box-shadow:0 6px 30px rgba(32,59,80,.19);font:15px/1.55 system-ui,sans-serif;box-sizing:border-box}
    .am-analytics-panel[hidden]{display:none!important}
    .am-analytics-panel h2{font:600 19px/1.3 Georgia,serif;color:#203B50;margin:0 0 8px}
    .am-analytics-panel p{margin:0 0 12px}
    .am-analytics-panel a{color:#203B50;text-decoration:underline}
    .am-analytics-actions{display:flex;gap:8px;flex-wrap:wrap}
    .am-analytics-actions button{flex:1 1 130px;min-height:44px;background:#203B50;color:#fff;border:1px solid #203B50;border-radius:8px;padding:10px;font:600 14px/1.25 system-ui,sans-serif;cursor:pointer}
    .am-analytics-preference{background:transparent;color:inherit;text-decoration:underline;font:inherit;border:0;cursor:pointer;padding:4px 8px;min-height:44px}
    .am-analytics-actions button:focus-visible,.am-analytics-preference:focus-visible{outline:3px solid #856526;outline-offset:3px}
    @media(max-width:680px){.am-analytics-panel{width:100%;padding:12px;font-size:13px;line-height:1.42}.am-analytics-panel h2{font-size:16px;margin-bottom:5px}.am-analytics-panel p{margin-bottom:8px}.am-analytics-actions button{flex:1 1 110px;font-size:13px;padding:8px}}
    body:has(.am-analytics-panel:not([hidden])) .sticky-cta{display:none!important}
  `;
  document.head.append(style);

  const panel = document.createElement("section");
  panel.className = "am-analytics-panel";
  panel.setAttribute("aria-labelledby", "am-analytics-title");
  panel.hidden = true;
  panel.innerHTML = `
    <h2 id="am-analytics-title">Cookies de medição opcionais</h2>
    <p>Medição de visitas e cliques pelo Google Analytics, sem publicidade. Recusar não afeta o acesso. Altere a escolha no rodapé. <a href="/privacidade.html">Política de Privacidade</a>.</p>
    <div class="am-analytics-actions">
      <button type="button" data-choice="denied">Recusar</button>
      <button type="button" data-choice="granted">Aceitar medição</button>
    </div>
  `;
  (document.querySelector(".consent-slot") || document.body).append(panel);
  const preference = document.createElement("button");
  preference.type = "button";
  preference.className = "am-analytics-preference";
  preference.textContent = "Preferências de cookies";
  preference.setAttribute("aria-expanded", "false");
  panel.id = "am-analytics-panel";
  preference.setAttribute("aria-controls", panel.id);
  (document.querySelector("footer") || document.body).append(preference);

  function show(open) {
    panel.hidden = !open;
    preference.setAttribute("aria-expanded", String(open));
  }
  preference.addEventListener("click", () => {
    show(panel.hidden);
    if (!panel.hidden) {
      if (typeof preference.insertAdjacentElement === "function") preference.insertAdjacentElement("afterend", panel);
      panel.querySelector("button").focus({preventScroll:false});
    }
  });

  panel.addEventListener("click", e => {
    const button = e.target instanceof Element ? e.target.closest("button[data-choice]") : null;
    if (!button) return;
    decision = button.dataset.choice;
    const saved = remember(decision);
    show(false);
    if (decision === "granted") start();
    else {
      const wasActive = stop();
      // Reload only if revocation was persisted, to unload the already running library.
      if (wasActive && saved) location.reload();
    }
  });

  decision = readChoice();
  if (decision === "granted") start();
  else {
    removeAnalyticsCookies();
    if (decision === null) show(true);
  }

  // A choice in one tab applies to other open tabs too.
  window.addEventListener("storage", e => {
    if (e.key !== CHOICE && e.key !== null) return;
    const next = readChoice();
    if (next === decision) return;
    decision = next;
    if (next === "granted") { show(false); start(); }
    else {
      const wasActive = stop();
      show(next === null);
      if (wasActive) location.reload();
    }
  });
})();
