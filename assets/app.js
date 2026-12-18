/* Haus Deichbrise – Entwurf */
(function () {
  "use strict";

  var EMAIL = "deichbrise_nib@yahoo.com";
  var MIN_NIGHTS = 3;
  var WEEK_PRICE = 700;      // € pro Woche, keine Saisonpreise
  var CLEANING = 100;        // € Endreinigung, obligatorisch
  var DISCOUNT = 0.10;       // Direkt-Vorteil ab 7 Nächten
  var eur = function (v) { return v.toLocaleString("de-DE", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €"; };

  /* ---------- Fotos ----------
     Fotos einfach als img/foto-01.jpg, foto-02.jpg ... ablegen.
     Fehlt eine Datei, erscheint ein farbiger Platzhalter. */
  var PHOTOS = [
    ["foto-01.jpg", "Haus & Garten"],
    ["foto-02.jpg", "Wohnzimmer"],
    ["foto-03.jpg", "Küche"],
    ["foto-04.jpg", "Schlafzimmer"],
    ["foto-05.jpg", "Kinderzimmer"],
    ["foto-06.jpg", "Badezimmer"],
    ["foto-07.jpg", "Terrasse"],
    ["foto-08.jpg", "Garten mit Apfelbaum"],
    ["foto-09.jpg", "Umgebung"]
  ];
  var tones = ["", "g2", "g3"];

  function placeholder(label, i) {
    var d = document.createElement("div");
    d.className = "tile " + tones[i % 3];
    d.innerHTML = "<em>Foto folgt: " + label + "</em>";
    return d;
  }

  function photo(file, label, i) {
    var img = new Image();
    img.alt = label + " – Haus Deichbrise, Niebüll";
    img.loading = "lazy";
    img.src = "img/" + file;
    img.onerror = function () { img.replaceWith(placeholder(label, i)); };
    return img;
  }

  var gallery = document.getElementById("gallery");
  if (gallery) {
    PHOTOS.forEach(function (p, i) {
      var f = document.createElement("figure");
      if (i === 0) f.className = "big";
      f.appendChild(photo(p[0], p[1], i));
      gallery.appendChild(f);
    });
  }
  document.querySelectorAll("[data-photo]").forEach(function (el, i) {
    el.appendChild(photo(el.dataset.photo, el.dataset.label, i));
  });

  /* ---------- Formular ---------- */
  var form = document.getElementById("requestForm");
  if (!form) return;

  var arrival = form.querySelector("#arrival");
  var departure = form.querySelector("#departure");
  var adults = form.querySelector("#adults");
  var children = form.querySelector("#children");
  var agesWrap = form.querySelector("#childAges");
  var agesField = form.querySelector("#agesField");
  var summary = form.querySelector("#summary");

  var today = new Date().toISOString().slice(0, 10);
  arrival.min = today;
  departure.min = today;

  function nights() {
    if (!arrival.value || !departure.value) return 0;
    return Math.round((new Date(departure.value) - new Date(arrival.value)) / 86400000);
  }

  function renderAges() {
    var n = parseInt(children.value, 10) || 0;
    var old = Array.prototype.map.call(agesWrap.querySelectorAll("select"), function (s) { return s.value; });
    agesWrap.innerHTML = "";
    for (var i = 0; i < n; i++) {
      var s = document.createElement("select");
      s.setAttribute("aria-label", "Alter Kind " + (i + 1));
      var html = "";
      for (var a = 0; a <= 17; a++) html += "<option value='" + a + "'>" + (a === 0 ? "unter 1" : a) + " J.</option>";
      s.innerHTML = html;
      s.value = old[i] || "6";
      s.style.cssText = "font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--sand)";
      agesWrap.appendChild(s);
    }
    agesField.style.display = n ? "" : "none";
    checkGuests();
  }

  function checkGuests() {
    var total = (parseInt(adults.value, 10) || 0) + (parseInt(children.value, 10) || 0);
    agesField.classList.toggle("invalid", total > 4);
    if (total > 4 && !children.value) agesField.style.display = "";
  }

  function updateSummary() {
    var n = nights();
    if (n > 0) {
      var fmt = function (v) { return new Date(v).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }); };
      var html = "<strong>" + n + " Nächte</strong> · " + fmt(arrival.value) + " bis " + fmt(departure.value);
      if (window.DB_CAL && window.DB_CAL.overlaps(arrival.value, departure.value)) {
        html += "<br>In diesem Zeitraum ist das Haus schon belegt.";
        n = 0;
      } else if (n < MIN_NIGHTS) {
        html += "<br>Mindestaufenthalt: " + MIN_NIGHTS + " Nächte.";
      } else if (n >= 7) {
        var rent = Math.round(WEEK_PRICE / 7 * n * 100) / 100;
        var off = Math.round(rent * DISCOUNT * 100) / 100;
        html += "<br>Mietpreis " + eur(rent) + " − 10 % Direkt-Vorteil " + eur(off) + " + Endreinigung " + eur(CLEANING) +
          "<br><strong>Richtpreis: " + eur(rent - off + CLEANING) + "</strong> · zzgl. 200 € Kaution (wird erstattet)";
      } else {
        html += "<br>Tipp: Ab 7 Nächten spart ihr 10 % auf den Mietpreis.";
      }
      summary.innerHTML = html + (n >= MIN_NIGHTS ? "<br><small>Unverbindlich. Den verbindlichen Preis nennt euch der Vermieter im Angebot.</small>" : "");
      summary.classList.add("show");
    } else {
      summary.classList.remove("show");
    }
  }

  arrival.addEventListener("change", function () {
    if (arrival.value) {
      var d = new Date(arrival.value); d.setDate(d.getDate() + 1);
      departure.min = d.toISOString().slice(0, 10);
      if (!departure.value || departure.value <= arrival.value) {
        var w = new Date(arrival.value); w.setDate(w.getDate() + 7);
        var wIso = w.toISOString().slice(0, 10);
        if (!(window.DB_CAL && window.DB_CAL.overlaps(arrival.value, wIso))) departure.value = wIso;
      }
    }
    updateSummary();
  });
  departure.addEventListener("change", updateSummary);
  children.addEventListener("change", renderAges);
  adults.addEventListener("change", checkGuests);
  renderAges();

  function setInvalid(el, bad) {
    var f = el.closest(".field");
    if (f) f.classList.toggle("invalid", bad);
    return !bad;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll(".field input[required]").forEach(function (el) {
      var bad = !el.value.trim() || (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
      ok = setInvalid(el, bad) && ok;
    });
    var clash = window.DB_CAL && window.DB_CAL.overlaps(arrival.value, departure.value);
    document.getElementById("depErr").textContent = clash
      ? "In diesem Zeitraum ist das Haus schon belegt. Bitte im Kalender einen freien Zeitraum wählen."
      : "Bitte mindestens " + MIN_NIGHTS + " Nächte wählen.";
    ok = setInvalid(departure, !departure.value || nights() < MIN_NIGHTS || clash) && ok;
    var sunday = arrival.value && new Date(arrival.value + "T12:00").getDay() === 0;
    arrival.closest(".field").querySelector(".err").textContent = sunday ? "Anreise ist Montag bis Samstag möglich." : "Bitte Anreisedatum wählen.";
    ok = setInvalid(arrival, !arrival.value || sunday) && ok;
    var total = (parseInt(adults.value, 10) || 0) + (parseInt(children.value, 10) || 0);
    if (total > 4) { agesField.classList.add("invalid"); agesField.style.display = ""; ok = false; }
    var consent = form.querySelector("#terms").checked && form.querySelector("#privacy").checked;
    form.querySelector("#consentErr").style.display = consent ? "none" : "block";
    ok = ok && consent;
    if (!ok) {
      var first = form.querySelector(".invalid, #consentErr[style*='block']");
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    var v = function (id) { return (form.querySelector("#" + id).value || "").trim(); };
    var ages = Array.prototype.map.call(agesWrap.querySelectorAll("select"), function (s) { return s.value === "0" ? "unter 1" : s.value; });
    var fmt = function (val) { return new Date(val).toLocaleDateString("de-DE"); };
    var extras = [];
    if (form.querySelector("[name=Babybett]").checked) extras.push("Babybett");
    if (form.querySelector("[name=Hochstuhl]").checked) extras.push("Kinderhochstuhl");

    var body = [
      "Hallo Herr Mommsen,",
      "",
      "ich möchte Haus Deichbrise unverbindlich anfragen (Direktanfrage über die Webseite, 10 % Direkt-Vorteil):",
      "",
      "REISEZEITRAUM",
      "Anreise: " + fmt(arrival.value),
      "Abreise: " + fmt(departure.value) + " (" + nights() + " Nächte)",
      "Flexibel: " + v("flex"),
      "",
      "REISENDE",
      "Erwachsene: " + adults.value,
      "Kinder: " + children.value + (ages.length ? " (Alter: " + ages.join(", ") + ")" : ""),
      "Extras: " + (extras.length ? extras.join(", ") : "keine"),
      "Ankunftszeit: " + (v("eta") || "noch offen"),
      "",
      "KONTAKT",
      v("firstname") + " " + v("lastname"),
      v("street"),
      v("zip") + " " + v("city"),
      v("country"),
      "Telefon: " + v("phone"),
      "E-Mail: " + v("email"),
      "",
      "NACHRICHT",
      v("message") || "–",
      "",
      "Die Mietbedingungen habe ich zur Kenntnis genommen.",
      "",
      "Viele Grüße",
      v("firstname") + " " + v("lastname")
    ].join("\n");

    var subject = "Anfrage Haus Deichbrise: " + fmt(arrival.value) + " – " + fmt(departure.value) + " (" + v("lastname") + ")";
    window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    form.querySelector("#success").style.display = "block";
  });

  form.querySelectorAll("input").forEach(function (el) {
    el.addEventListener("input", function () { var f = el.closest(".field"); if (f) f.classList.remove("invalid"); });
  });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
