# Änderungen gegenüber Tensai75/NZBDonkey

Diese Anleitung beschreibt ausschließlich den Fork **mbaumgae81/NZBDonkey**. Der ursprüngliche Autor des Upstreams ist **Tensai75**. Der Fork basiert auf Upstream `v1.8.0` und die veröffentlichte Erweiterung trägt `1.8.1 Monkey Fork 1` (Manifest-Version `1.8.1`).

## Vergleich auf einen Blick

| Bereich | Original NZBDonkey | Dieser Fork |
|---|---|---|
| Linkdaten | Normale Suche arbeitet mit den von NZBDonkey weitergereichten Suchdaten. | Bewahrt den vollständigen Original-NZBLNK für den Monkey-Pfad (`h`, `g`, `d`, optional `t`, `p`). |
| Normale Suchmaschinen | Suchen in NZB-Suchmaschinen und leiten eine brauchbare NZB an Browser-Ziele weiter. | Unverändert verfügbar; im optionalen Modus laufen sie zuerst. |
| Neuer Adapter | Nicht vorhanden. | **NZB-Monkey-Adapter** unter **General settings → NZB Monkey adapter**. |
| Standardverhalten bei aktiviertem Monkey | Nicht zutreffend. | **Directly queue with NZB Monkey**: direkter, abwärtskompatibler Server-Queue-Pfad. |
| Optionaler Ablauf | Nicht zutreffend. | **Search enabled engines first, then NZB Monkey**: normale Engines zuerst, einmaliger Server-Fallback nur ohne brauchbare NZB. |
| Zustellung | Browser besitzt das Ergebnis und seine Downloadziele. | Bei Monkey-Annahme besitzt der Server Suche und SABnzbd-Zustellung. |

## Einstellung und Beispielbilder

Die Bilder stammen aus dem tatsächlich geladenen Release `v1.8.1-monkey-fork.1` in einem isolierten Browserprofil. Sie enthalten ausschließlich `adapter.example.invalid` und einen nicht echten Testtoken; der Token wird im Passwortfeld nicht angezeigt.

![Aktivierter Monkey-Adapter im Standardmodus.](bilder/01-monkey-direkt.png)

*Direktmodus: Monkey ist aktiviert, die URL ist ein absichtlich ungültiger Beispielhost und kein Produktionssystem.*

![Aktivierter Monkey-Adapter im Modus „Search enabled engines first, then NZB Monkey“.](bilder/02-suchmaschinen-zuerst.png)

*Suchmaschinen-zuerst: dieselbe reale Release-Erweiterung, gleiches isoliertes Testprofil.*

Die Oberfläche des getesteten Builds zeigt die englischen Labels **General settings**, **NZB Monkey adapter**, **Use NZB Monkey**, **Adapter URL**, **Adapter token** und **NZBLNK processing**. Die zwei auswählbaren Werte heißen exakt **Directly queue with NZB Monkey** und **Search enabled engines first, then NZB Monkey**.

## Ablaufregeln

### 1. Direkter Modus (Vorgabe)

Nach Aktivierung von Monkey übergibt jeder gültige NZBLNK sofort den unveränderten vollständigen Link an `<Adapter-URL>/api/queue`. Das ist der Standard und wahrt die Kompatibilität zu bereits eingerichteten Monkey-Fork-Installationen. In diesem Pfad laufen weder Browser-Suchmaschinen noch Browser-NZB-Prüfung oder Browser-Downloadziele.

### 2. Suchmaschinen zuerst (optional)

1. NZBDonkey führt die aktivierten normalen Suchmaschinen in der konfigurierten sequentiellen oder parallelen Reihenfolge aus.
2. Liefert eine davon eine brauchbare NZB, verbleibt sie vollständig im Browser: Prüfung, Dialog und konfigurierte Ziele sind die normalen NZBDonkey-Abläufe.
3. Liefert keine Engine eine brauchbare NZB, tritt ein gewöhnlicher Engine-Fehler auf oder ist keine Engine aktiviert, sendet die Erweiterung den **unveränderten vollständigen Original-NZBLNK genau einmal** an Monkey.
4. Ein Abbruch beziehungsweise `AbortError` ist kein leeres Ergebnis: er wird weitergegeben und löst keinen Monkey-Fallback aus.

Wenn Monkey deaktiviert ist, verwendet NZBDonkey immer nur die normalen Suchmaschinen.

## Queue-Annahme ist kein fertiger Download

Eine Antwort `202 Accepted` bedeutet: Der Adapter hat den Auftrag dauerhaft in seine Server-Warteschlange aufgenommen. Sie bedeutet **nicht**, dass eine NZB im Browser heruntergeladen wurde oder dass SABnzbd bereits fertig geladen hat.

Nach der Annahme besitzt der Server den weiteren Ablauf:

- NNTP-Suche,
- serverseitige Queue- und Wiederholungslogik,
- serverseitig konfigurierte SABnzbd-Zustellung.

Der Browser fragt die Queue nicht ab und lädt keine vom Server erzeugte NZB nach. Für denselben Monkey-gerouteten Link darf kein Browser-SABnzbd-Ziel zusätzlich eingerichtet werden, sonst drohen doppelte Downloads. Die Trennung ist absichtlich: **Browser-Ergebnis gehört dem Browser, Monkey-Queue-Ergebnis gehört dem Server.**

## Adapterdaten, Fehler und Sicherheit

Die Erweiterung speichert Adapter-URL und Adapter-Token lokal in ihrem eigenen Browser-Speicher. Das ist getrennt vom Login der Adapter-Weboberfläche und vom SABnzbd-API-Key. Der eingetragene Monkey-Token darf mit oder ohne `Bearer ` beginnen; beim Senden wird der Header korrekt als Bearer-Token aufgebaut.

Der Adapter muss `POST /api/queue` mit `{ "nzblnk": "..." }` annehmen und bei Erfolg `202` samt `id`, `state`, `accepted: true` und `duplicate` zurückgeben. Fehler werden nicht als Erfolg umgedeutet:

- `401`: Token abgelehnt
- `403`: Zugriff verweigert
- `404`: Queue-Endpunkt fehlt
- `429`: Adapter beschäftigt oder Queue voll
- `422`: NZBLNK abgelehnt
- sonstige HTTP-Status, ungültige `202`-Antwort oder Timeout: keine bestätigte Queue-Annahme

Pro verarbeitetem NZBLNK stellt NZBDonkey höchstens eine Monkey-Queue-Anfrage. Kapazität, Suchzeit, NNTP-Zugang und Zustellung liegen beim Adapter-Server.

## Installation und Updates

Das Release-ZIP ist eine entpackt zu ladende Chrome/Brave-MV3-Erweiterung. Endnutzer brauchen **kein npm**. ZIP herunterladen, optional gegen `SHA256SUMS` prüfen, entpacken und über den Entwicklermodus in `brave://extensions` oder `chrome://extensions` den Ordner mit `manifest.json` laden. Es gibt kein Store-Signing und kein automatisches Update. Für Updates die Dateien im gleichen Ordner ersetzen und die Erweiterung neu laden; die bestehende Erweiterung nicht entfernen.
