/* Einwilligung (ADR 0008): Google Analytics 4 lädt direkt (gtag.js, ohne Google Tag Manager) erst, wenn im Banner
   von CookieScript die Kategorie "performance" erlaubt ist. Vorher geht keine Anfrage an Google.
   Schnittstelle: VianuEinwilligung.erlaubt(kategorien), VianuEinwilligung.pruefe(), VianuEinwilligung.aktiv() (Google Analytics geladen).
   Events und currentState() stammen aus dem Banner-Skript von CookieScript (Stand 18.12.2026). */
(function () {
  "use strict";
  var GA_ID = "G-S0T51NT25Z";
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

  function ladeAnalytics(kategorien) {
    if (geladen) return;
    geladen = true;
    window.gtag = gtag;
    gtag("consent", "update", zustand(kategorien));
    gtag("js", new Date());
    gtag("config", GA_ID);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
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
      else ladeAnalytics(kategorien);
    } else if (geladen) {
      // Widerruf: Google bekommt "denied", nach dem Neuladen ist Google Analytics nicht mehr auf der Seite.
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
