/* Einwilligung (ADR 0007): Google Tag Manager lädt erst, wenn im Banner von CookieScript
   die Kategorie "performance" erlaubt ist (im Container läuft nur Google Analytics 4). Vorher geht keine Anfrage an Google.
   Schnittstelle: VianuEinwilligung.erlaubt(kategorien), VianuEinwilligung.pruefe(), VianuEinwilligung.aktiv() (Google Tag Manager geladen).
   Events und currentState() stammen aus dem Banner-Skript von CookieScript (Stand 18.12.2026). */
(function () {
  "use strict";
  var GTM_ID = "GTM-MX4ST532";
  var FREIGABE = ["performance"];
  var geladen = false;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function erlaubt(kategorien) {
    if (!kategorien || !kategorien.length) return false;
    return FREIGABE.some(function (k) { return kategorien.indexOf(k) !== -1; });
  }

  function zustand(kategorien) {
    var hat = function (k) { return kategorien && kategorien.indexOf(k) !== -1 ? "granted" : "denied"; };
    return {
      analytics_storage: hat("performance"),
      ad_storage: hat("targeting"),
      ad_user_data: hat("targeting"),
      ad_personalization: hat("targeting"),
    };
  }

  function ladeGtm(kategorien) {
    if (geladen) return;
    geladen = true;
    gtag("consent", "update", zustand(kategorien));
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(s);
  }

  function aktuelleKategorien() {
    var cs = window.CookieScript && window.CookieScript.instance;
    if (!cs || typeof cs.currentState !== "function") return null;
    var z = cs.currentState();
    return z && z.categories ? z.categories : [];
  }

  function pruefe() {
    var kategorien = aktuelleKategorien();
    if (kategorien === null) return;
    if (erlaubt(kategorien)) {
      if (geladen) gtag("consent", "update", zustand(kategorien));
      else ladeGtm(kategorien);
    } else if (geladen) {
      // Widerruf: Google bekommt "denied", nach dem Neuladen ist Google Tag Manager nicht mehr auf der Seite.
      gtag("consent", "update", zustand([]));
      window.location.reload();
    }
  }

  function knoepfe() {
    var cs = window.CookieScript && window.CookieScript.instance;
    document.querySelectorAll("[data-cookie-einstellungen]").forEach(function (k) {
      if (!cs || typeof cs.show !== "function" || k.hasAttribute("data-bereit")) return;
      k.setAttribute("data-bereit", "");
      k.hidden = false;
      k.addEventListener("click", function () { cs.show(); });
    });
  }

  ["CookieScriptLoaded", "CookieScriptCurrentState", "CookieScriptAccept", "CookieScriptAcceptAll", "CookieScriptReject"].forEach(function (name) {
    document.addEventListener(name, pruefe);
  });
  document.addEventListener("CookieScriptLoaded", knoepfe);

  window.VianuEinwilligung = { erlaubt: erlaubt, pruefe: pruefe, aktiv: function () { return geladen; } };
  pruefe();
  knoepfe();
})();
