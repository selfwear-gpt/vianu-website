/*
  Videomessung: meldet, was Besuchende selbst mit einem Video tun, als Ereignis direkt an Google Analytics 4
  (gtag("event", ...)). Gemeldet wird nur, wenn Google Analytics nach Einwilligung geladen ist
  (VianuEinwilligung.aktiv(), ADR 0008). Ohne Einwilligung wird nichts gesammelt.
  Ereignisse (Namen wie bei der YouTube-Messung von GA4, damit sie in denselben Berichten landen):
    video_start     Person startet das Video selbst (nur ohne Autoplay, Autoplay setzt data-autoplay)
    video_ton_an    Person schaltet den Ton ein
    video_progress  25, 50 und 75 Prozent, je Seitenaufruf einmal, getrennt nach Ton an und aus
    video_complete  ein ganzer Durchlauf (auch in der Schleife), getrennt nach Ton an und aus
    video_pause     Person hält an, solange das Video im Bild ist (Pause beim Wegscrollen zählt nicht)
  Parameter: video_title (data-video-titel), video_percent, video_provider ("vianu"), video_ton ("an" oder "aus").
  Schnittstelle: beobachte(video, melde) hängt die Messung an ein Video, melde(ereignis) bekommt ein Objekt.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    var api = factory();
    root.VianuVideomessung = api;
    if (root.document) {
      var melde = function (ereignis) {
        if (!root.VianuEinwilligung || !root.VianuEinwilligung.aktiv || !root.VianuEinwilligung.aktiv()) return;
        if (typeof root.gtag !== "function") return;
        var parameter = {};
        for (var k in ereignis) if (k !== "event") parameter[k] = ereignis[k];
        root.gtag("event", ereignis.event, parameter);
      };
      var start = function () {
        Array.prototype.forEach.call(root.document.querySelectorAll("video[data-video-titel]"), function (video) {
          api.beobachte(video, melde);
        });
      };
      if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start);
      else start();
    }
  }
})(this, function () {
  var STUFEN = [25, 50, 75];

  function tonAn(video) { return !video.muted && video.volume > 0; }

  function imBild(video) {
    if (!video.getBoundingClientRect || typeof window === "undefined") return true;
    var r = video.getBoundingClientRect();
    var hoehe = window.innerHeight || 0;
    var sichtbar = Math.min(r.bottom, hoehe) - Math.max(r.top, 0);
    return r.height > 0 && sichtbar / r.height >= 0.25;
  }

  function beobachte(video, melde) {
    var titel = video.getAttribute("data-video-titel");
    var gemeldet = {};
    var letzteZeit = 0;
    var tonWarAn = tonAn(video);

    function sende(name, prozent, nurEinmal) {
      var ton = tonAn(video) ? "an" : "aus";
      var schluessel = name + "|" + (prozent === undefined ? "" : prozent) + "|" + ton;
      if (nurEinmal && gemeldet[schluessel]) return;
      gemeldet[schluessel] = true;
      var ereignis = { event: name, video_title: titel, video_provider: "vianu", video_ton: ton };
      if (prozent !== undefined) ereignis.video_percent = prozent;
      melde(ereignis);
    }

    video.addEventListener("play", function () {
      if (!video.hasAttribute("data-autoplay")) sende("video_start", undefined, true);
    });
    video.addEventListener("volumechange", function () {
      var an = tonAn(video);
      if (an && !tonWarAn) sende("video_ton_an", undefined, true);
      tonWarAn = an;
    });
    video.addEventListener("pause", function () {
      if (!video.ended && imBild(video)) sende("video_pause", Math.round((video.currentTime / video.duration) * 100) || 0, false);
    });
    video.addEventListener("timeupdate", function () {
      var dauer = video.duration;
      if (!dauer || !isFinite(dauer)) return;
      var zeit = video.currentTime;
      // In der Schleife springt die Zeit vom Ende zurück an den Anfang: das ist ein ganzer Durchlauf
      if (zeit + 1 < letzteZeit && letzteZeit >= dauer * 0.9) sende("video_complete", 100, true);
      letzteZeit = zeit;
      var prozent = (zeit / dauer) * 100;
      STUFEN.forEach(function (stufe) { if (prozent >= stufe) sende("video_progress", stufe, true); });
    });
    video.addEventListener("ended", function () { sende("video_complete", 100, true); letzteZeit = 0; });
  }

  return { beobachte: beobachte };
});
