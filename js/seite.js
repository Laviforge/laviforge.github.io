/* Laviforge – kleine Helfer für die Website.
   1. Das ☰-Menü auf dem Handy
   2. Inhalte gleiten beim Scrollen herein (aus bei "Bewegung reduzieren")
   3. E-Mail-Adresse erst im Browser zusammensetzen (Schutz vor Spam-Bots)
   4. Sprungmarken (#projekte usw.): weich scrollen, Adresse bleibt ohne #anker,
      beim Neuladen startet die Seite oben */

// Beim Neuladen nicht an die alte Scroll-Position springen, sondern oben starten
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

document.addEventListener("DOMContentLoaded", function () {

  /* ---------- 1. Menü ---------- */
  var knopf = document.querySelector(".menue-knopf");
  var menue = document.getElementById("menue");

  function menueSchliessen() {
    if (!knopf) return;
    knopf.setAttribute("aria-expanded", "false");
    knopf.setAttribute("aria-label", "Menü öffnen");
    menue.classList.remove("offen");
  }

  if (knopf && menue) {
    knopf.addEventListener("click", function () {
      var offen = knopf.getAttribute("aria-expanded") === "true";
      if (offen) {
        menueSchliessen();
      } else {
        knopf.setAttribute("aria-expanded", "true");
        knopf.setAttribute("aria-label", "Menü schließen");
        menue.classList.add("offen");
      }
    });
    // Nach einem Tipp auf einen Link geht das Menü wieder zu
    menue.addEventListener("click", function (e) {
      if (e.target.closest("a")) menueSchliessen();
    });
    // Esc schließt das Menü
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && knopf.getAttribute("aria-expanded") === "true") {
        menueSchliessen();
        knopf.focus();
      }
    });
    // Wird das Fenster breit, gilt wieder das normale Menü
    window.matchMedia("(min-width: 761px)").addEventListener("change", menueSchliessen);
  }

  /* ---------- 2. Hereingleiten beim Scrollen ---------- */
  var teile = document.querySelectorAll(".gleiten");
  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (ruhig || !("IntersectionObserver" in window)) {
    teile.forEach(function (t) { t.classList.add("sichtbar"); });
  } else {
    var beobachter = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("sichtbar");
          beobachter.unobserve(e.target);   // nur einmal hereingleiten
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    teile.forEach(function (t) { beobachter.observe(t); });
  }

  /* ---------- 3. E-Mail ---------- */
  document.querySelectorAll(".mail").forEach(function (platz) {
    var adresse = platz.dataset.u + "@" + platz.dataset.d + "." + platz.dataset.t;
    var link = document.createElement("a");
    link.href = "mai" + "lto:" + adresse;
    link.textContent = adresse;
    platz.replaceWith(link);
  });

  /* ---------- 4. Sprungmarken ohne #anker in der Adresse ---------- */
  function adresseOhneAnker() {
    if (location.hash) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
  }

  function hinspringen(id, weich) {
    var verhalten = weich && !ruhig ? "smooth" : "auto";
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: verhalten });
      return true;
    }
    var ziel = document.getElementById(id);
    if (!ziel) return false;
    ziel.scrollIntoView({ behavior: verhalten, block: "start" });  // CSS scroll-padding beachtet die Kopfleiste
    // Tastatur-Fokus mitnehmen (für Tastatur und Bildschirmleser), ohne erneut zu springen
    if (!ziel.hasAttribute("tabindex")) ziel.setAttribute("tabindex", "-1");
    ziel.focus({ preventScroll: true });
    return true;
  }

  // Klicks auf Links zu einer Stelle auf DIESER Seite: selbst scrollen, kein #anker in die Adresse
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[href]");
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var url = new URL(link.href, location.href);
    if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname) return;
    if (hinspringen(decodeURIComponent(url.hash.slice(1)), true)) {
      e.preventDefault();
      adresseOhneAnker();
    }
  });

  // Aufruf von außen mit #anker (z. B. laviforge.github.io/#downloads): hinspringen,
  // danach den Anker aus der Adresse nehmen, damit ein Neuladen wieder oben startet.
  if (location.hash) {
    var id = decodeURIComponent(location.hash.slice(1));
    // Kurz warten, bis der Browser seinen eigenen Sprung zum Anker fertig hat. Würde der Anker
    // vorher entfernt, springt der Browser sonst zurück nach oben.
    window.addEventListener("load", function () {
      setTimeout(function () {
        hinspringen(id, false);
        setTimeout(adresseOhneAnker, 300);
      }, 100);
    });
  } else {
    window.scrollTo(0, 0);
  }

  // Anker später geändert (z. B. #… selbst in die Adresszeile getippt): genauso behandeln
  window.addEventListener("hashchange", function () {
    if (!location.hash) return;
    hinspringen(decodeURIComponent(location.hash.slice(1)), true);
    adresseOhneAnker();
  });
});
