/*
  Farbton des Seitengrunds. Der beige Grund nimmt leicht die Farbe der Karte an, die gerade die Fenstermitte kreuzt.
  Schnittstelle: farbeVon(klassen) -> "gelb" | "pink" | "rot" | "", tonFuer(karten, mitte) -> "gelb" | "pink" | "".
  Im Browser setzt das Skript body[data-ton]. Die Farben und der Übergang stehen nur im CSS (components.css,
  Abschnitt "Farbflächen"). Ohne Skript bleibt der Grund beige. Bei reduzierter Bewegung wechselt der Ton ohne Übergang.
*/
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else api.starte(root);
})(this, function () {
  function farbeVon(klassen) {
    var m = /(?:^|\s)flaeche--(gelb|pink|rot)(?:\s|$)/.exec(klassen || "");
    return m ? m[1] : "";
  }

  // karten: [{ oben, unten, farbe }] in Fensterkoordinaten. Dunkelrot färbt den Grund nicht.
  function tonFuer(karten, mitte) {
    for (var i = 0; i < karten.length; i++) {
      var k = karten[i];
      if (k.oben <= mitte && k.unten > mitte) return k.farbe === "rot" ? "" : k.farbe;
    }
    return "";
  }

  function starte(fenster) {
    var doc = fenster.document;
    var elemente = Array.prototype.slice.call(doc.querySelectorAll(".flaeche"));
    if (!elemente.length) return;
    var geplant = false;

    function aktualisiere() {
      geplant = false;
      var karten = elemente.map(function (e) {
        var r = e.getBoundingClientRect();
        return { oben: r.top, unten: r.bottom, farbe: farbeVon(e.className) };
      });
      var ton = tonFuer(karten, fenster.innerHeight / 2);
      if (doc.body.getAttribute("data-ton") !== ton) {
        if (ton) doc.body.setAttribute("data-ton", ton);
        else doc.body.removeAttribute("data-ton");
      }
    }
    function plane() {
      if (geplant) return;
      geplant = true;
      fenster.requestAnimationFrame(aktualisiere);
    }
    fenster.addEventListener("scroll", plane, { passive: true });
    fenster.addEventListener("resize", plane);
    aktualisiere();
  }

  return { farbeVon: farbeVon, tonFuer: tonFuer, starte: starte };
});
