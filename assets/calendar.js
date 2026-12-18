/* Haus Deichbrise – Belegungskalender
   Liest data/belegung.json (wird per GitHub Action aus dem iCal-Link erzeugt).
   Eine Buchung belegt die Nächte von "start" bis einen Tag vor "end".
   Am Abreisetag einer Buchung kann also neu angereist werden. */
(function () {
  "use strict";

  var MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

  var MIN_NIGHTS = 3;
  function isSunday(s) { return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay() === 0; }
  function canDepart(a, s) { return s >= addDays(a, MIN_NIGHTS) && !overlaps(a, s); }
  var booked = [];          // [{start:"YYYY-MM-DD", end:"YYYY-MM-DD"}]
  var loaded = false;

  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(s, n) {
    var p = s.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2] + n);
    return iso(d);
  }
  function nightBooked(day) {
    for (var i = 0; i < booked.length; i++) {
      if (day >= booked[i].start && day < booked[i].end) return true;
    }
    return false;
  }
  /* Gibt true zurück, wenn eine Nacht zwischen Anreise und Abreise belegt ist. */
  function overlaps(arr, dep) {
    if (!arr || !dep || dep <= arr) return false;
    for (var i = 0; i < booked.length; i++) {
      if (arr < booked[i].end && dep > booked[i].start) return true;
    }
    return false;
  }
  window.DB_CAL = { overlaps: overlaps, isLoaded: function () { return loaded; } };

  var root = document.getElementById("cal");
  if (!root) return;
  var monthsEl = document.getElementById("calMonths");
  var hint = document.getElementById("calHint");
  var prev = document.getElementById("calPrev");
  var next = document.getElementById("calNext");
  var upd = document.getElementById("calUpd");
  var arrival = document.getElementById("arrival");
  var departure = document.getElementById("departure");

  var now = new Date();
  var todayIso = iso(now);
  var first = new Date(now.getFullYear(), now.getMonth(), 1);
  var offset = 0;
  var MAX_OFFSET = 18;

  function setInput(el, val) {
    el.value = val;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function renderMonth(y, m) {
    var wrap = document.createElement("div");
    wrap.className = "cal-month";
    wrap.innerHTML = "<h4>" + MONTHS[m] + " " + y + "</h4>";
    var g = document.createElement("div");
    g.className = "cal-grid";
    WD.forEach(function (w) { var s = document.createElement("span"); s.className = "wd"; s.textContent = w; g.appendChild(s); });
    var startWd = (new Date(y, m, 1).getDay() + 6) % 7;
    for (var i = 0; i < startWd; i++) g.appendChild(document.createElement("span"));
    var days = new Date(y, m + 1, 0).getDate();
    var a = arrival.value, d = departure.value, pick = picking();
    for (var day = 1; day <= days; day++) {
      var s = iso(new Date(y, m, day));
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = day;
      b.dataset.day = s;
      var cls = [];
      if (s < todayIso) { cls.push("past"); b.disabled = true; }
      else if (nightBooked(s)) {
        cls.push("booked");
        b.setAttribute("aria-label", s + " belegt");
        // Ein belegter Tag kann Abreisetag sein, wenn die Nächte davor frei sind
        if (!(pick && s > a && !overlaps(a, s))) b.disabled = true;
      } else if (pick && s > a && s < addDays(a, MIN_NIGHTS)) {
        cls.push("short"); b.title = "Mindestaufenthalt " + MIN_NIGHTS + " Nächte";
      } else if (isSunday(s) && !(pick && s > a)) {
        cls.push("noarr"); b.title = "Keine Anreise am Sonntag";
      }
      if (s === todayIso) cls.push("today");
      if (s === a || s === d) cls.push("sel");
      else if (a && d && s > a && s < d) cls.push("in");
      b.className = cls.join(" ");
      g.appendChild(b);
    }
    wrap.appendChild(g);
    return wrap;
  }

  /* Abreise wird gewählt, solange Anreise steht und noch kein gültiger Abreisetag */
  function picking() {
    var a = arrival.value, d = departure.value;
    return !!a && (!d || d <= a || !canDepart(a, d));
  }

  function setHint(text, warn) {
    hint.textContent = text;
    hint.classList.toggle("warn", !!warn);
  }

  function render() {
    monthsEl.innerHTML = "";
    for (var k = 0; k < 2; k++) {
      var dt = new Date(first.getFullYear(), first.getMonth() + offset + k, 1);
      monthsEl.appendChild(renderMonth(dt.getFullYear(), dt.getMonth()));
    }
    prev.disabled = offset <= 0;
    next.disabled = offset >= MAX_OFFSET;
    var a = arrival.value, d = departure.value;
    if (a && d && d > a && overlaps(a, d)) setHint("Zeitraum überschneidet sich mit einer Belegung – bitte anderen Abreisetag wählen", true);
    else if (a && d && d > a && d < addDays(a, MIN_NIGHTS)) setHint("Mindestaufenthalt " + MIN_NIGHTS + " Nächte – bitte späteren Abreisetag wählen", true);
    else if (a && (!d || d <= a)) setHint("Jetzt Abreisetag wählen (mind. " + MIN_NIGHTS + " Nächte)");
    else if (a && d) setHint("Zeitraum gewählt – neuer Klick wählt neue Anreise");
    else setHint("Anreisetag wählen (Mo–Sa)");
  }

  monthsEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-day]");
    if (!b || b.disabled) return;
    var s = b.dataset.day, a = arrival.value;
    if (picking() && s > a) {
      // Abreisetag immer ins Feld übernehmen; ist er ungültig, zeigt der Hinweis warum
      setInput(departure, s);
      return;
    }
    if (nightBooked(s)) return;
    if (isSunday(s)) {
      render();
      setHint("Am Sonntag ist keine Anreise möglich – bitte Montag bis Samstag wählen", true);
      return;
    }
    // neue Anreise
    arrival.value = s;
    departure.min = addDays(s, MIN_NIGHTS);
    setInput(departure, "");
  });
  prev.addEventListener("click", function () { if (offset > 0) { offset--; render(); } });
  next.addEventListener("click", function () { if (offset < MAX_OFFSET) { offset++; render(); } });
  arrival.addEventListener("change", render);
  departure.addEventListener("change", render);

  render();

  fetch("data/belegung.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (j) {
      booked = (j.booked || []).filter(function (x) { return x.end > todayIso; });
      loaded = true;
      if (j.updated) {
        var u = new Date(j.updated);
        upd.textContent = "Stand: " + u.toLocaleDateString("de-DE") + ", " + u.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr";
      }
      render();
    })
    .catch(function () { upd.textContent = "Belegung konnte nicht geladen werden"; });
})();
