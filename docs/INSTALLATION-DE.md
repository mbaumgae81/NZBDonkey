# NZBDonkey Monkey-Integration installieren

Diese Erweiterung übergibt vollständige `nzblnk:`-Links an die **serververwaltete
NZB-Monkey-/SABnzbd-Warteschlange**. Nach der HTTP-202-Annahme ist der Auftrag
dauerhaft beim Server eingereiht. NZBDonkey pollt nicht, lädt keine NZB herunter
und sendet sie nicht an lokale Download-Ziele.

## Voraussetzungen

- Ein NZB-Monkey-Adapter mit Bearer-Authentifizierung und serverseitig
  eingerichteter SABnzbd-Anbindung.
- Die Adapter-API muss `POST /api/queue` mit JSON `{"nzblnk":"..."}`
  unterstützen und `202 {"id":"...","state":"...","accepted":true,"duplicate":false}`
  zurückgeben. Der Server verwaltet Suche, Warteschlange und SABnzbd; Details
  stehen im Queue-Dashboard des Servers.

## Erweiterung installieren

1. Das bisherige NZBDonkey deaktivieren, damit Links nicht doppelt abgefangen
   werden.
2. Passendes Archiv aus diesem Verzeichnis entpacken:
   - Chromium/Chrome/Brave: `nzbdonkey-monkey-queue-brave.zip`
   - Firefox: `nzbdonkey-monkey-queue-firefox.zip`
3. Chrome/Chromium: `chrome://extensions` öffnen, **Entwicklermodus**
   aktivieren, **Entpackte Erweiterung laden** wählen und das entpackte
   Verzeichnis mit `manifest.json` auswählen.
4. Brave: `brave://extensions` öffnen, den Schalter **Entwicklermodus**
   aktivieren, **Entpackte Erweiterung laden** wählen und das entpackte
   Verzeichnis mit `manifest.json` auswählen — nicht das ZIP und nicht die
   einzelne Manifest-Datei.
5. Firefox: `about:debugging#/runtime/this-firefox` öffnen, **Temporäres Add-on
   laden** wählen und die `manifest.json` im entpackten Verzeichnis auswählen.
   (Eine dauerhafte Firefox-Installation benötigt eine signierte XPI.)

## Monkey konfigurieren

1. NZBDonkey öffnen und **Allgemeine Einstellungen** wählen.
2. Im Abschnitt **NZB-Monkey-Adapter** **NZB Monkey verwenden** aktivieren.
3. Adapter-URL und Token eintragen. Das Token darf roh oder mit dem Präfix
   `Bearer ` eingegeben werden; Leerzeichen werden entfernt.
4. SABnzbd **nicht** als NZBDonkey-Ziel für diesen Monkey-Modus einrichten.
   SABnzbd wird ausschließlich vom Server verwaltet. Fortschritt und Fehler im
   Queue-Dashboard des Servers prüfen.

URL und Token liegen ausschließlich in `browser.storage.local`; sie werden nicht
über die Browser-Synchronisierung übertragen. Der Token wird nur im HTTP-Header
`Authorization` nach dem Bearer-Schema gesendet, niemals als URL-Parameter.

## Aktualisierung

Zum Aktualisieren die neuen Dateien in **dasselbe bereits entpackte
Erweiterungsverzeichnis** kopieren und die vorhandene Erweiterung auf der
Erweiterungsseite neu laden. Nicht entfernen und nicht erneut als neues Add-on
laden: Dadurch bleiben die Erweiterungs-ID und die lokalen Monkey-Einstellungen
(URL und Token) erhalten.

## Verhalten und Fehler

- Bei aktivierter Integration wird der vollständige Original-Link einmal an
  `POST /api/queue` gesendet. `accepted: true` bedeutet nur, dass der Server
  den Auftrag angenommen hat; es bedeutet nicht, dass die NZB bereits gefunden
  oder heruntergeladen wurde.
- Ein Duplikat wird als bereits angenommener Queue-Auftrag protokolliert.
- 401 weist auf einen abgelehnten Token hin; bei 429 ist die Warteschlange
  beschäftigt oder voll. URL, Token und Dashboard prüfen.
- Ist Monkey deaktiviert, bleibt das bisherige Verhalten mit den normalen
  Suchmaschinen und den lokal konfigurierten Zielen unverändert.
