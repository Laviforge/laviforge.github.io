/* Laviforge – kleine Helfer für die Website.
   1. Das ☰-Menü auf dem Handy
   2. Inhalte gleiten beim Scrollen herein (aus bei "Bewegung reduzieren")
   3. E-Mail-Adresse erst im Browser zusammensetzen (Schutz vor Spam-Bots) */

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
});
