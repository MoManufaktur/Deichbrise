/* Haus Deichbrise – Entwurf */
(function () {
  "use strict";

  var EMAIL = "deichbrise_nib@yahoo.com";
  // Versand über FormSubmit (kein Konto nötig). Die allererste Anfrage löst eine
  // Bestätigungs-Mail an EMAIL aus, die einmal angeklickt werden muss.
  var ENDPOINT = "https://formsubmit.co/ajax/" + EMAIL;
  var MIN_NIGHTS = 3;
  var WEEK_PRICE = 700;      // € pro Woche, keine Saisonpreise
  var CLEANING = 100;        // € Endreinigung, obligatorisch
  var DISCOUNT = 0.10;       // Direkt-Vorteil ab 7 Nächten
  var eur = function (v) { return v.toLocaleString("de-DE", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €"; };

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function scrollTo(el) { el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" }); }

  /* ---------- Galerie: Vollbild-Ansicht ----------
     Ohne JavaScript öffnen die Links einfach das große Bild. */
  var links = Array.prototype.slice.call(document.querySelectorAll(".gal-link"));
  var lb = document.getElementById("lightbox");
  if (lb && links.length && typeof lb.showModal === "function") {
    var lbImg = document.getElementById("lbImg"), lbCap = document.getElementById("lbCap"), lbCount = document.getElementById("lbCount");
    var current = 0, opener = null;
    function show(i) {
      current = (i + links.length) % links.length;
      var a = links[current], img = a.querySelector("img"), cap = a.parentNode.querySelector("figcaption");
      lbImg.src = a.getAttribute("href");
      lbImg.alt = img.alt;
      lbCap.textContent = cap ? cap.textContent : "";
      lbCount.textContent = "Bild " + (current + 1) + " von " + links.length;
    }
    links.forEach(function (a, i) {
      a.setAttribute("aria-label", (a.parentNode.querySelector("figcaption") || {}).textContent + " – groß anzeigen");
      a.addEventListener("click", function (e) {
        e.preventDefault(); opener = a; show(i); lb.showModal();
        document.getElementById("lbClose").focus();
      });
    });
    document.getElementById("lbPrev").addEventListener("click", function () { show(current - 1); });
    document.getElementById("lbNext").addEventListener("click", function () { show(current + 1); });
    document.getElementById("lbClose").addEventListener("click", function () { lb.close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
    });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener("close", function () { if (opener) opener.focus(); });
  }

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

  form.querySelectorAll(".field").forEach(function (f, i) {
    var err = f.querySelector(".err"), ctl = f.querySelector("input, select, textarea");
    if (err && ctl) { err.id = err.id || "err-" + i; ctl.setAttribute("aria-describedby", err.id); }
  });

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
      s.id = "childAge" + i;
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
    if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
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
    if (total > 4) { agesField.classList.add("invalid"); agesField.style.display = ""; children.setAttribute("aria-invalid", "true"); ok = false; }
    else children.removeAttribute("aria-invalid");
    var consent = form.querySelector("#terms").checked && form.querySelector("#privacy").checked;
    form.querySelector("#consentErr").style.display = consent ? "none" : "block";
    ok = ok && consent;
    if (!ok) {
      var first = form.querySelector("[aria-invalid=true]") ||
        (form.querySelector("#agesField.invalid select")) ||
        (!form.querySelector("#terms").checked ? form.querySelector("#terms") : form.querySelector("#privacy"));
      if (first) { scrollTo(first); first.focus({ preventScroll: true }); }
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
      "Die Mietbedingungen und die Hausordnung habe ich gelesen und akzeptiere sie.",
      "",
      "Viele Grüße",
      v("firstname") + " " + v("lastname")
    ].join("\n");

    var subject = "Anfrage Haus Deichbrise: " + fmt(arrival.value) + " – " + fmt(departure.value) + " (" + v("lastname") + ")";
    var mailto = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

    var payload = {
      _subject: subject,
      _template: "box",
      _captcha: "false",
      _honey: (form.querySelector("[name=_honey]") || {}).value || "",
      "Name": v("firstname") + " " + v("lastname"),
      "email": v("email"),
      "Telefon": v("phone"),
      "Anreise": fmt(arrival.value),
      "Abreise": fmt(departure.value) + " (" + nights() + " Nächte)",
      "Anfrage": body
    };

    var btn = form.querySelector("button[type=submit]");
    var okBox = form.querySelector("#success");
    var failBox = form.querySelector("#sendFail");
    function showFallback(own) {
      okBox.style.display = "none";
      failBox.querySelector("#failTitle").textContent = own
        ? "Eure Anfrage ist fertig vorbereitet."
        : "Die Anfrage konnte gerade nicht automatisch gesendet werden.";
      failBox.querySelector("#failSub").textContent = own
        ? "Wählt euer Mailkonto, prüft die Mail und klickt auf „Senden“:"
        : "Eure Angaben sind nicht verloren. Bitte schickt sie auf einem dieser Wege:";
      btn.disabled = false;
      btn.textContent = "Unverbindlich anfragen";
      failBox.querySelector("#mailtoLink").href = mailto;
      var to = encodeURIComponent(EMAIL), su = encodeURIComponent(subject), bo = encodeURIComponent(body);
      failBox.querySelector("#gmailLink").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + to + "&su=" + su + "&body=" + bo;
      failBox.querySelector("#outlookLink").href = "https://outlook.live.com/mail/0/deeplink/compose?to=" + to + "&subject=" + su + "&body=" + bo;
      failBox.querySelector("#yahooLink").href = "https://compose.mail.yahoo.com/?to=" + to + "&subject=" + su + "&body=" + bo;
      failBox.querySelector("#copyText").value = "An: " + EMAIL + "\nBetreff: " + subject + "\n\n" + body;
      failBox.style.display = "block";
      scrollTo(failBox); failBox.focus({ preventScroll: true });
      }

    if (useOwnMail) { useOwnMail = false; showFallback(true); return; }

    btn.disabled = true;
    btn.textContent = "Wird gesendet …";
    okBox.style.display = "none";
    failBox.style.display = "none";

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (res) {
        clearTimeout(timer);
        if (String(res.success) === "true") {
          okBox.style.display = "block";
          btn.textContent = "Anfrage gesendet";
          scrollTo(okBox); okBox.focus({ preventScroll: true });
        } else {
          throw new Error(res.message || "Versand fehlgeschlagen");
        }
      })
      .catch(function () {
        clearTimeout(timer);
        showFallback();
      });
  });

  var useOwnMail = false;
  var ownMail = form.querySelector("#ownMail");
  if (ownMail) ownMail.addEventListener("click", function () {
    useOwnMail = true;
    if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { cancelable: true }));
    setTimeout(function () { useOwnMail = false; }, 0);
  });

  var copyBtn = form.querySelector("#copyBtn");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var ta = form.querySelector("#copyText");
    ta.select();
    var done = function () { copyBtn.textContent = "Kopiert ✓"; };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, function () { document.execCommand("copy"); done(); });
    else { document.execCommand("copy"); done(); }
  });

  form.querySelectorAll("input").forEach(function (el) {
    el.addEventListener("input", function () { var f = el.closest(".field"); if (f) f.classList.remove("invalid"); el.removeAttribute("aria-invalid"); });
  });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
