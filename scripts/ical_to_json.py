#!/usr/bin/env python3
"""Belegungskalender synchronisieren.

Liest einen oder mehrere iCal-Links (Booking.com, Holidu, Airbnb ...) aus der
Umgebungsvariable ICAL_URLS (ein Link pro Zeile) und schreibt die belegten
Zeiträume nach data/belegung.json.

Datenschutz: Es werden NUR Datumsbereiche gespeichert, keine Namen, keine
Beschreibungen. Der iCal-Link selbst bleibt geheim (GitHub Secret).

Format der Ausgabe:
  {"updated": "2026-12-17T22:00:00Z",
   "booked": [{"start": "2027-01-03", "end": "2027-01-10"}, ...]}
"end" ist der Abreisetag (wie in iCal üblich, exklusiv). Am Abreisetag
kann also wieder angereist werden.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.request

# Alle Blöcke werden 1:1 als Belegung übernommen (Booking.com ist der führende Kalender).
# Optional: MAX_BLOCK_DAYS > 0 ignoriert Blöcke, die länger sind (z. B. geschlossener Kalender).
MAX_BLOCK_DAYS = int(os.environ.get("MAX_BLOCK_DAYS", "0"))

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "belegung.json")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Deichbrise-Kalendersync/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


def parse_date(value):
    m = re.match(r"(\d{4})(\d{2})(\d{2})", value)
    if not m:
        raise ValueError("Unbekanntes Datum: " + value)
    return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))


def parse_ics(text):
    if "BEGIN:VCALENDAR" not in text:
        raise ValueError("Antwort ist kein iCal-Kalender")
    # Zeilenfortsetzungen (RFC 5545) zusammenfügen
    text = re.sub(r"\r?\n[ \t]", "", text)
    events, cur = [], None
    for line in text.splitlines():
        line = line.strip()
        if line == "BEGIN:VEVENT":
            cur = {}
        elif line == "END:VEVENT":
            if cur is not None and "start" in cur:
                if "end" not in cur:
                    cur["end"] = cur["start"] + dt.timedelta(days=1)
                events.append(cur)
            cur = None
        elif cur is not None and ":" in line:
            key, val = line.split(":", 1)
            name = key.split(";")[0].upper()
            if name == "DTSTART":
                cur["start"] = parse_date(val)
            elif name == "DTEND":
                cur["end"] = parse_date(val)
    return events


def merge(ranges):
    ranges = sorted(ranges)
    out = []
    for s, e in ranges:
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out


def main():
    urls = [u.strip() for u in os.environ.get("ICAL_URLS", "").splitlines() if u.strip()]
    if not urls:
        print("Fehler: ICAL_URLS ist leer (GitHub Secret anlegen).", file=sys.stderr)
        return 1
    today = dt.date.today()
    ranges = []
    for i, url in enumerate(urls, 1):
        try:
            events = parse_ics(fetch(url))
        except Exception as exc:  # Kalender nicht erreichbar: alte Daten behalten
            print(f"Fehler bei Kalender {i}: {exc}", file=sys.stderr)
            return 1
        print(f"Kalender {i}: {len(events)} Einträge")
        for e in events:
            if e["end"] <= today:
                continue
            days = (e["end"] - e["start"]).days
            if MAX_BLOCK_DAYS and days > MAX_BLOCK_DAYS:
                print(f"  WARNUNG: Block {e['start']} bis {e['end']} ({days} Tage) ignoriert. "
                      "Ist der Kalender auf dem Portal geschlossen?")
                continue
            ranges.append((e["start"], e["end"]))
    booked = [{"start": s.isoformat(), "end": e.isoformat()} for s, e in merge(ranges)]

    new = {"booked": booked}
    try:
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f)
        if old.get("booked") == booked:
            print("Keine Änderung.")
            return 0
    except (OSError, ValueError):
        pass
    new["updated"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"updated": new["updated"], "booked": booked}, f, ensure_ascii=False, indent=1)
    print(f"{len(booked)} belegte Zeiträume gespeichert.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
