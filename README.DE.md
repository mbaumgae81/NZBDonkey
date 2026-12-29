[![Chrome users](https://img.shields.io/chrome-web-store/users/edkhpdceeinkcacjdgebjehipmnbomce?style=plastic&label=Chrome%20users)](https://chrome.google.com/webstore/detail/nzbdonkey/edkhpdceeinkcacjdgebjehipmnbomce)
[![Firefox users](https://img.shields.io/amo/users/nzbdonkey?style=plastic&label=Firefox%20users)](https://addons.mozilla.org/de/firefox/addon/nzbdonkey/)
[![Latest release](https://img.shields.io/github/v/release/Tensai75/NZBDonkey?include_prereleases&display_name=tag&logo=github&label=latest%20release&style=plastic)](https://github.com/Tensai75/NZBDonkey/releases/latest)
[![Latest stable release](https://img.shields.io/github/v/release/Tensai75/NZBDonkey?display_name=tag&logo=github&label=latest%20stable%20release&style=plastic)](https://github.com/Tensai75/NZBDonkey/releases/latest)
[![Workflow status](https://img.shields.io/github/actions/workflow/status/Tensai75/NZBDonkey/semantic_release.yaml?style=plastic)](https://github.com/Tensai75/NZBDonkey/actions/workflows/semantic_release.yaml)

![NZBDonkey logo](https://raw.githubusercontent.com/Tensai75/NZBDonkey/master/icons/NZBDonkey_128.png 'NZBDonkey Logo')

# NZBDonkey

### Die ultimative NZB-Datei-Downloader-Erweiterung für Chrome und Firefox

## Dieser eigenständige Fork

Dies ist ein eigenständiger Fork, der von **mbaumgae81** gepflegt wird, von [Tensai75/NZBDonkey](https://github.com/Tensai75/NZBDonkey), dessen ursprünglicher Autor **Tensai75** ist. Er behält Namen, Copyright- und MIT-Lizenzhinweise des Upstreams bei und ergänzt das unten beschriebene Routing für den NZB-Monkey-Adapter. Fork-Release **1.9.1 Monkey Fork 2** hat die numerische Manifest-Version `1.9.1`; die Upstream-Basis ist `v1.8.0` mit zusätzlichen Fork-Commits und der NZBKing-Anmeldung aus Upstream-Commit `b52eaf6` (v1.9.0). Er ist kein offizielles Upstream-, Chrome-Web-Store-, Firefox-Add-ons- oder Auto-Update-Release.

## Download und manuelle Installation

Die gebaute `NZBDonkey-Monkey-Fork-v1.9.1-chrome.zip` aus dem GitHub-Release dieses Forks herunterladen und mit der beigefügten `SHA256SUMS` prüfen. Das ZIP enthält eine vorgebaute, entpackt zu ladende Chrome/Brave-MV3-Erweiterung; es ist kein npm-Paket und wird nicht über einen Extension-Store installiert.

Die vollständige deutsche Anleitung für Brave/Chrome und die NZB-Monkey-Konfiguration liegt im Release-Asset `INSTALLATION-DE.txt`.

## NZBKing-Anmeldung

Ab Fork-Version 1.9.1 wird die authentifizierte NZBKing-Suchmaschine aus Upstream unterstützt. Nach dem Update den entfernten alten NZBKing-Eintrag aus der aktuellen Vorlage neu hinzufügen und dort NZBKing-Benutzernamen und Passwort speichern. Die Erweiterung benötigt dafür die zusätzliche Cookie-Berechtigung. Vollständige Einrichtung, Speicherungshinweise und Prüfgrenzen stehen im [Haupt-README](README.md#nzbking-mit-benutzerkonto-ab-191). Ein echter Konto-Login und Such-/Downloaddurchlauf sind noch nicht verifiziert.

## Unterstützte Zielanwendungen

<a href="#" title="local download"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/download.png" title="local download" alt="Download" width="48"/></a>
<a href="https://sabnzbd.org/" title="Sabnzbd"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/sabnzbd.png" alt="Sabnzbd" width="48"/></a>
<a href="https://nzbget.com/" title="NZBGet"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/nzbget.png" alt="NZBGet" width="48"/></a>
<a href="https://www.synology.com/en-global/dsm/packages/DownloadStation" title="Synology Download Station"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/synology.png" alt="Synology Downloadstation" width="48"/></a>
<a href="https://jdownloader.org/" title="JDownloader"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/jdownloader.png" alt="JDownloader 2" width="48"/></a>
<a href="https://premiumize.me" title="Premiumize.me"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/premiumize.png" alt="Premiumize.me" width="48"/></a>
<a href="https://torbox.app" title="Torbox.app"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/torbox.png" alt="Torbox.app" width="48"/></a>

## Beschreibung

Add-on, um NZB-Dateien automatisch herunterzuladen oder sie an NZBGet, SABnzbd, Synology DownloadStation, JDwonloader, Premiumize.me oder Torbox.app zu senden.

- Funktioniert entweder mit NZBLNK-Links oder mit Header-, Passwort- und Titelinformationen, die als reiner Text bereitgestellt werden.
- Sucht sequentiell oder gleichzeitig in verschiedenen NZB-Suchmaschinen
- Bietet die Möglichkeit, NZB-Dateidownloads von beliebigen Websites abzufangen und zu verarbeiten
- Hochgradig konfigurierbar
  - Es können mehrere Zielanwendungen für die NZB-Datei konfiguriert werden:
    - Download in den Download-Ordner des Browsers
    - Direktes Senden an SABnzbd, NZBGet, Synology DownloadStation, JDownloader, Premiumize.me oder Torbox.app
  - Unterstützung von Kategorien (sofern von der Zielanwendung unterstützt)
    - Die Kategorien können für jede Zielanwendung mit verschiedenen Optionen frei konfiguriert werden:
      - Automatisches Setzen einer Kategorie auf Basis des Titels oder Dateinamens der NZB-Datei (mit Fallback-Option)
      - Festlegen einer Standardkategorie für alle NZB-Dateien
      - Manuelle Auswahl der Kategorie aus den Kategorien der Zielanwendung
  - Aktivieren/Deaktivieren der NZB-Dateivollständigkeitsprüfung mit separaten Schwellenwerten für Datei- und Segmentvollständigkeit
  - NZB-Suchmaschinen können aus bestehenden Vorlagen oder völlig frei eingerichtet werden
  - und mehr...

## NZB-Monkey-Adapter und Suchverantwortung

NZBDonkey kann einen **vollständigen originalen NZBLNK** (`h`, `g`, `d`, optional `t` und `p`) an einen NZB-Monkey-Adapter übergeben. Die Konfiguration befindet sich unter **Allgemeine Einstellungen → NZB-Monkey-Adapter**:

- Die **Adapter-URL** ist die Basis-URL; NZBDonkey sendet an `<base>/api/queue`.
- Das **Adapter-Token** wird als `Authorization: Bearer <token>` gesendet. Ein eingefügtes Präfix `Bearer ` wird akzeptiert und vor dem Senden entfernt. Die Erweiterung speichert URL und Token nur im lokalen Browser-Speicher. Dies ist getrennt von der Anmeldung der Adapter-Weboberfläche und vom eigenen API-Key von SABnzbd.
- Der Adapter muss `POST /api/queue` mit `{ "nzblnk": "..." }` akzeptieren und `202` mit `id`, `state`, `accepted: true` und `duplicate` zurückgeben.

### Einen Modus auswählen

Ist **NZB Monkey verwenden** aktiviert, stehen zwei Modi zur Auswahl:

1. **Direkt mit NZB Monkey einreihen** — Standard- und Kompatibilitätsmodus. Jeder gültige NZBLNK geht direkt an Monkey; Browser-Suchmaschinen, NZB-Prüfung, Browser-Downloads und NZBDonkey-Ziele werden umgangen. Das erhält das Verhalten von Installationen, die bereits vor dieser Einstellung existierten.
2. **Zuerst aktivierte Suchmaschinen, dann NZB Monkey** — NZBDonkey verwendet zuerst die aktivierten normalen Suchmaschinen in der eingestellten sequentiellen oder parallelen Reihenfolge. Eine gültige NZB aus einer Suchmaschine bleibt browserverwaltet und durchläuft die normale Prüfung, den Dialog und die konfigurierten Ziele. Nur wenn keine aktivierte Suchmaschine eine verwendbare NZB liefert, übergibt NZBDonkey den **unveränderten vollständigen originalen NZBLNK** genau einmal an Monkey. Sind keine Suchmaschinen aktiviert, fällt ein gültiger NZBLNK in diesem Modus ebenfalls auf Monkey zurück.

Ist Monkey deaktiviert, nutzt NZBDonkey immer die normalen Suchmaschinen und sendet kein Ergebnis an Monkey. Abbruch/`AbortError` gilt nicht als leeres Ergebnis und löst keine Monkey-Übergabe aus.

### Queue-Besitz und Fehler

Ein erfolgreiches `202` ist eine dauerhafte Annahme durch die Server-Warteschlange und kein Browser-NZB-Download. Monkey besitzt die anschließende NNTP-Suche und die serverseitig konfigurierte SABnzbd-Zustellung. Für denselben an Monkey übergebenen Link darf kein Browser-SABnzbd-Ziel konfiguriert werden, da sonst doppelte Downloads entstehen können. Die normale NZBDonkey-Zielkette wird nur für browserseitig gefundene NZBs verwendet.

Adapterfehler beenden die Monkey-Route und werden von NZBDonkey angezeigt: `401` Token abgelehnt, `403` verweigert, `404` Queue-Endpunkt fehlt, `429` beschäftigt/voll, `422` NZBLNK abgelehnt, andere HTTP-Status als Fehler der Queue-Anfrage, ungültige `202`-Antworten als Annahmefehler und Zeitüberschreitungen als Timeout. Im Modus Suchmaschinen zuerst gelten normale Suchmaschinenfehler, ungültige Ergebnisse und leere Antworten als keine verwendbare NZB und erlauben den einen Monkey-Fallback; Abbruch bleibt Abbruch.

**Grenzen:** NZBDonkey sendet pro verarbeitetem NZBLNK höchstens eine Monkey-Queue-Anfrage und fragt die Queue nicht ab; eine serverseitig erzeugte NZB wird nicht im Browser heruntergeladen. Aufnahme-Kapazität des Adapters, Such-Timeout, Wiederholungsstrategie, NNTP-Zugang und SABnzbd-Zustellung liegen beim Server. Suchmaschinen zuerst wiederholt fehlgeschlagene Browser-Suchmaschinen nicht mehr als einmal über Monkey und kann einen ungültigen NZBLNK vor der Adapter-Anfrage nicht reparieren.

## Lokaler Build und Standard-Listen

Abhängigkeiten mit `npm ci` (oder beim Aktualisieren mit `npm install`) installieren und anschließend ausführen:

```bash
npm test
npm run compile
npm run build
```

`npm test` führt die fokussierten Node-Tests aus. `npm run compile` prüft Vue/TypeScript, und `npm run build` erzeugt die Chrome-MV3-Erweiterung unter `dist/chrome-mv3`; für Firefox dient `npm run build:firefox`. Der lokale Build verwendet funktionierende Standard-Listen-URLs für `Tensai75/NZBDonkey` auf dem Branch `master`. Für einen Fork nur mit `WXT_REPOSITORY_NAME=owner/repository` und `WXT_BRANCH_NAME=branch` überschreiben; URLs für Kategorien, Interception-Domains und Suchmaschinen müssen erreichbar bleiben.

Die Erweiterung installiert oder betreibt Monkey nicht: Monkey-Endpunkt/Token, NNTP-Zugangsdaten, Queue-Zustand und SABnzbd-Zustellung bleiben serverseitig. Dieses Repository installiert, lädt oder verändert keine vorhandene Browser-Erweiterung und keinen Produktionsadapter.
