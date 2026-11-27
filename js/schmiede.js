/* „Schmiede selbst!“ – kleines Minispiel auf der 404-Seite.
   - Klick, Tippen, Leertaste oder Enter auf den Amboss = ein Schlag
   - Hammer schwingt, Funken spritzen (nicht bei „Bewegung reduzieren“), Klang spielt
     (schnelle Schläge überlagern sich), das Eisen glüht heller und kühlt langsam ab
   - Zähler mit Rängen. NICHTS wird gespeichert: keine Cookies, kein localStorage. */

document.addEventListener("DOMContentLoaded", function () {
  var amboss = document.querySelector(".amboss-knopf");
  if (!amboss) return;

  var hammer = amboss.querySelector(".spiel-hammer");
  var funkenPlatz = amboss.querySelector(".spiel-funken");
  var glutSchein = amboss.querySelector(".spiel-glut");
  var hitzeEllipse = amboss.querySelector(".spiel-hitze");
  var weissglut = amboss.querySelector(".spiel-weissglut");
  var zahl = document.querySelector(".spiel-zahl");
  var rangFeld = document.querySelector(".spiel-rang");
  var stand = document.querySelector(".spiel-stand");
  var ansage = document.getElementById("spiel-ansage");
  var tonKnopf = document.querySelector(".spiel-ton");

  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  var schlaege = 0;
  var rang = "";
  var tonAn = true;

  /* ---------- Ränge ---------- */
  var RAENGE = [[500, "Zwergenkönig"], [100, "Meisterschmied"], [50, "Geselle"], [10, "Lehrling"]];
  function rangFuer(n) {
    for (var i = 0; i < RAENGE.length; i++) if (n >= RAENGE[i][0]) return RAENGE[i][1];
    return "";
  }

  /* ---------- Klang (Web Audio: jeder Schlag eine eigene Wiedergabe, sie überlagern sich) ---------- */
  var KLANG_URL = "/klaenge/amboss.mp3";
  var LAUTSTAERKE = 0.6;
  var MAX_GLEICHZEITIG = 8;          // damit Dauerfeuer nicht immer lauter wird
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var ctx = null, laufend = [], dekodieren = null;

  // Datei schon beim Laden der Seite holen (nur von dieser Website), entpackt wird beim 1. Schlag
  var laden = (AudioCtx && window.fetch)
    ? fetch(KLANG_URL).then(function (a) { return a.ok ? a.arrayBuffer() : null; })
                      .catch(function () { return null; })
    : Promise.resolve(null);

  // Alle Schläge warten auf DASSELBE Entpacken. So geht auch bei schnellen ersten
  // Schlägen kein Klang verloren, während die Datei noch geladen oder entpackt wird.
  function klangBereit() {
    if (!dekodieren) {
      dekodieren = laden.then(function (d) {
        if (!d) return null;
        return new Promise(function (fertig) {
          // ältere Safari kennen nur die Rückruf-Form von decodeAudioData
          ctx.decodeAudioData(d, fertig, function () { fertig(null); });
        });
      }).catch(function () { return null; });
    }
    return dekodieren;
  }

  function klangSpielen() {
    if (!tonAn) return;
    try {
      if (!AudioCtx) { var a = new Audio(KLANG_URL); a.volume = LAUTSTAERKE; a.play().catch(function () {}); return; }
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === "suspended") ctx.resume();
      klangBereit().then(function (b) {
        if (!b || !tonAn) return;
        var quelle = ctx.createBufferSource();
        var gain = ctx.createGain();
        gain.gain.value = LAUTSTAERKE;
        quelle.buffer = b;
        quelle.connect(gain);
        gain.connect(ctx.destination);
        quelle.onended = function () { laufend = laufend.filter(function (q) { return q !== quelle; }); };
        laufend.push(quelle);
        if (laufend.length > MAX_GLEICHZEITIG) { try { laufend.shift().stop(); } catch (e) {} }
        quelle.start();
      }).catch(function () {});
    } catch (e) { /* Klang ist nur Schmuck: still weitermachen */ }
  }

  /* ---------- Hitze: jeder Schlag heller, danach langsam abkühlen ---------- */
  var hitze = 0, letzteZeit = null, laeuft = false;
  var ABKUEHLEN_PRO_SEKUNDE = 0.33;   // von ganz heiß bis kalt in etwa 3 Sekunden

  function hitzeZeigen() {
    glutSchein.style.opacity = (0.25 + 0.75 * hitze).toFixed(3);
    glutSchein.style.transform = "translateX(-50%) scale(" + (1 + 0.35 * hitze).toFixed(3) + ")";
    hitzeEllipse.setAttribute("opacity", (0.6 + 0.4 * hitze).toFixed(3));
    weissglut.setAttribute("opacity", (0.85 * hitze).toFixed(3));
  }
  function abkuehlen(zeit) {
    if (letzteZeit === null) letzteZeit = zeit;
    hitze = Math.max(0, hitze - ABKUEHLEN_PRO_SEKUNDE * (zeit - letzteZeit) / 1000);
    letzteZeit = zeit;
    hitzeZeigen();
    if (hitze > 0) requestAnimationFrame(abkuehlen); else { laeuft = false; letzteZeit = null; }
  }
  function aufheizen() {
    hitze = Math.min(1, hitze + 0.18);
    hitzeZeigen();
    if (!laeuft) { laeuft = true; letzteZeit = null; requestAnimationFrame(abkuehlen); }
  }

  /* ---------- Hammer und Funken (nicht bei „Bewegung reduzieren“) ---------- */
  function hammerSchwingen() {
    hammer.classList.remove("schlag");
    void hammer.getBoundingClientRect();  // Animation auch bei schnellen Schlägen neu starten
    hammer.classList.add("schlag");
  }
  var FARBEN = ["#ffd27a", "#ff9f3d", "#ffe3a3", "#ffc15c", "#fff0c9"];
  function funkenSpruehen() {
    var anzahl = 16 + Math.floor(Math.random() * 5);
    for (var i = 0; i < anzahl; i++) {
      var f = document.createElement("span");
      var winkel = (-90 + (Math.random() - 0.5) * 140) * Math.PI / 180;   // meist nach oben
      var weite = 50 + Math.random() * 110;
      var groesse = 2 + Math.random() * 3;
      var dauer = 450 + Math.random() * 450;
      f.className = "spiel-funke";
      f.style.setProperty("--dx", (Math.cos(winkel) * weite).toFixed(1) + "px");
      f.style.setProperty("--dy", (Math.sin(winkel) * weite).toFixed(1) + "px");
      f.style.setProperty("--dauer", dauer.toFixed(0) + "ms");
      f.style.width = f.style.height = groesse.toFixed(1) + "px";
      f.style.background = FARBEN[i % FARBEN.length];
      f.addEventListener("animationend", function () { this.remove(); });
      // Sicherung: Läuft die Animation nicht (z. B. Tab im Hintergrund), trotzdem aufräumen
      setTimeout(f.remove.bind(f), dauer + 200);
      funkenPlatz.appendChild(f);
    }
  }

  /* ---------- Ein Schlag ---------- */
  function schlag() {
    schlaege += 1;
    zahl.textContent = schlaege;
    if (!ruhig.matches) { hammerSchwingen(); funkenSpruehen(); }
    aufheizen();
    klangSpielen();
    var neu = rangFuer(schlaege);
    if (neu !== rang) {
      rang = neu;
      rangFeld.textContent = "· " + rang;
      ansage.textContent = "Neuer Rang: " + rang;     // für Bildschirmleser
      stand.classList.remove("aufleuchten");
      void stand.offsetWidth;
      stand.classList.add("aufleuchten");
    }
  }

  // Ein echter Knopf: Klick, Tippen, Enter und Leertaste lösen „click“ aus
  amboss.addEventListener("click", schlag);

  tonKnopf.addEventListener("click", function () {
    tonAn = !tonAn;
    tonKnopf.setAttribute("aria-pressed", tonAn ? "true" : "false");
    tonKnopf.textContent = tonAn ? "Ton: an" : "Ton: aus";
    if (!tonAn) laufend.forEach(function (q) { try { q.stop(); } catch (e) {} });
  });

  hitzeZeigen();
});
