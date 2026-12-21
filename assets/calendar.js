/* Haus Deichbrise – Belegungskalender
   Liest data/belegung.json (wird per GitHub Action aus dem iCal-Link erzeugt).
   Eine Buchung belegt die Nächte von "start" bis einen Tag vor "end".
   Am Abreisetag einer Buchung kann also neu angereist werden. */
(function () {
  "use strict";

  var MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  var WD_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var focusDay = null;        // Tag, der beim nächsten Rendern den Tastaturfokus bekommt
  var keepFocus = false;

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
    var mid = "calM" + y + "-" + m;
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-labelledby", mid);
    wrap.innerHTML = '<h3 class="cal-mtitle" id="' + mid + '">' + MONTHS[m] + " " + y + "</h3>";
    var g = document.createElement("div");
    g.className = "cal-grid";
    WD.forEach(function (w) { var s = document.createElement("span"); s.className = "wd"; s.setAttribute("aria-hidden", "true"); s.textContent = w; g.appendChild(s); });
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
      // Vollständige Ansage für Screenreader
      var dt = new Date(y, m, day), state = [];
      if (s === todayIso) state.push("heute");
      if (s === a) state.push("gewählte Anreise");
      if (s === d) state.push("gewählte Abreise");
      if (cls.indexOf("past") >= 0) state.push("vergangen");
      else if (cls.indexOf("booked") >= 0) state.push(b.disabled ? "belegt" : "belegt, als Abreisetag möglich");
      else if (cls.indexOf("short") >= 0) state.push("unter dem Mindestaufenthalt von " + MIN_NIGHTS + " Nächten");
      else if (cls.indexOf("noarr") >= 0) state.push("frei, aber keine Anreise am Sonntag");
      else state.push("frei");
      b.setAttribute("aria-label", WD_LONG[dt.getDay()] + ", " + day + ". " + MONTHS[m] + " " + y + ", " + state.join(", "));
      b.setAttribute("aria-pressed", (s === a || s === d) ? "true" : "false");
      b.tabIndex = -1;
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

    // Roving Tabindex: genau ein Tag ist per Tab erreichbar
    var btns = monthsEl.querySelectorAll("button[data-day]:not(:disabled)");
    var target = (focusDay && monthsEl.querySelector('button[data-day="' + focusDay + '"]:not(:disabled)')) ||
      (d && monthsEl.querySelector('button[data-day="' + d + '"]:not(:disabled)')) ||
      (a && monthsEl.querySelector('button[data-day="' + a + '"]:not(:disabled)')) || btns[0];
    if (!target && loaded && !a) setHint("In diesen Monaten ist alles belegt – bitte weiterblättern", true);
    if (target) {
      target.tabIndex = 0;
      if (keepFocus) target.focus();
    }
    keepFocus = false;
  }

  function moveFocus(from, delta) {
    var t = addDays(from, delta), step = delta > 0 ? 1 : -1;
    for (var n = 0; n < 400; n++) {
      if (t < todayIso) return;
      var winStart = iso(new Date(first.getFullYear(), first.getMonth() + offset, 1));
      var winEnd = iso(new Date(first.getFullYear(), first.getMonth() + offset + 2, 0));
      if (t < winStart && offset > 0) { offset--; }
      else if (t > winEnd && offset < MAX_OFFSET) { offset++; }
      else if (t < winStart || t > winEnd) return;
      render();
      var b = monthsEl.querySelector('button[data-day="' + t + '"]');
      if (b && !b.disabled) { focusDay = t; keepFocus = true; render(); return; }
      t = addDays(t, step);
    }
  }

  monthsEl.addEventListener("keydown", function (e) {
    var b = e.target.closest("button[data-day]");
    if (!b) return;
    var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (map[e.key]) { e.preventDefault(); moveFocus(b.dataset.day, map[e.key]); }
  });

  monthsEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-day]");
    if (!b || b.disabled) return;
    var s = b.dataset.day, a = arrival.value;
    focusDay = s; keepFocus = true;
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

  fetch("data/belegung.json?t=" + Date.now(), { cache: "no-store" })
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
