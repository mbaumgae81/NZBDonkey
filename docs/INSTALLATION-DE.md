# NZBDonkey Monkey-Integration installieren

Diese Erweiterung leitet vollständige `nzblnk:`-Links an einen bereits laufenden
NZB-Monkey-Adapter weiter. Der Adapter löst den Link auf; NZBDonkey verarbeitet
die zurückgelieferte NZB danach unverändert über den bestehenden Dialog,
Validierung und die konfigurierten Ziele (einschließlich SABnzbd).

## Voraussetzungen

- Ein NZB-Monkey-Adapter, der Bearer-Authentifizierung unterstützt.
- Die Adapter-API muss bereitstellen:
  - `POST /api/jobs` mit JSON `{"nzblnk":"..."}`; Antwort `202 {"id":"..."}`.
  - `GET /api/jobs?id=...`; Antwort mit `state` (`running` oder `finished`),
    `status` und `result` (`{"file":"..."}` bzw. `{"error":"..."}`).
  - `GET /api/download?file=...`; liefert den NZB-Inhalt.

## Erweiterung installieren

1. Das bisherige NZBDonkey im Browser deaktivieren, damit beide Versionen Links nicht doppelt abfangen. Bestehende Einstellungen vorher exportieren; die lokale Version kann einen getrennten Einstellungsspeicher haben. SABnzbd-Adresse und API-Schlüssel gegebenenfalls erneut konfigurieren.
2. Passendes ZIP aus `dist/` wählen:
   - Chrome/Chromium: `nzbdonkey-v1.8.0-chrome.zip`
   - Firefox: `nzbdonkey-v1.8.0-firefox.zip`
2. ZIP in ein Verzeichnis entpacken.
3. Chrome/Chromium: `chrome://extensions` öffnen, **Entwicklermodus** aktivieren,
   **Entpackte Erweiterung laden** wählen und das entpackte Verzeichnis auswählen.
4. Firefox: `about:debugging#/runtime/this-firefox` öffnen, **Temporäres Add-on
   laden** wählen und die `manifest.json` im entpackten Verzeichnis auswählen.
   (Für eine dauerhafte Firefox-Installation ist eine signierte XPI erforderlich.)

## Monkey konfigurieren

1. NZBDonkey öffnen und **Allgemeine Einstellungen** wählen.
2. Im Abschnitt **NZB-Monkey-Adapter** **NZB Monkey verwenden** aktivieren.
3. Adapter-URL und Token eingeben, beispielsweise
   `https://nzb-monkey.baumgaertner.dev`.
4. Die bestehenden NZB-Ziele wie SABnzbd unverändert konfigurieren.

URL und Token liegen ausschließlich in `browser.storage.local`; sie werden nicht
über die Browser-Synchronisierung übertragen. Der Token wird nur als
im HTTP-Header `Authorization` nach dem Bearer-Schema gesendet, niemals als URL-Parameter.

## Verhalten und Fehler

- Bei aktivierter Integration wird der vollständige Original-Link vor jeder
  normalen Suchmaschine an Monkey gesendet.
- `g` und `d` sind Pflichtparameter. Fehlt einer davon, bricht NZBDonkey mit einer
  klaren Fehlermeldung ab und startet **keine** normale Suche.
- Die Erweiterung pollt den Job alle zwei Sekunden und beendet nach 920 Sekunden.
  Jeder einzelne Netzwerkabruf ist auf 25 Sekunden begrenzt. Dadurch gibt es
  keinen einzelnen langen MV3-Service-Worker-Fetch; zusätzlich wird ungefähr
  alle 20 Sekunden eine harmlose Runtime-Abfrage ausgeführt.
- Ist Monkey deaktiviert, bleibt das bisherige Verhalten mit den normalen
  Suchmaschinen unverändert.
