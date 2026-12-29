# NZBDonkey – Monkey Fork

## Neu in 1.9.2 (Monkey Fork 3)

NZBKing verwendet jetzt `https://www.nzbking.com/search/`, auch bei bereits gespeicherten alten Suchvorlagen. Gruppe `g` wird als `gr` übertragen; Datum `d` (Unix-Sekunden) wird zum UTC-Kalendertag und als `from` und `to` gesendet. Ohne gültiges Datum entfällt der Datumsfilter. Gibt es keine passenden Trefferblöcke, wird einmal ohne Gruppen-/Datumsfilter gesucht, bevor der vorhandene Monkey-Fallback greift. Poster wird nicht erfunden: NZBLNK enthält dafür kein eigenes Feld. Archivpasswort und Titel werden nicht als Suchfilter übermittelt.

Die Parameter stammen aus der vom Nutzer beobachteten Website-Anfrage. Ein echter Konto-Suchtest bleibt offen; der direkte serverseitige Abruf von `/search/` lieferte HTTP 403. Automatisierte Tests prüfen Metadatenübergabe und Retry-Verhalten isoliert.

Aktuelles Paket: **[Release 1.9.2 Monkey Fork 3](https://github.com/mbaumgae81/NZBDonkey/releases/tag/v1.9.2-monkey-fork.3)**. Das ZIP `NZBDonkey-Monkey-Fork-v1.9.2-chrome.zip` im bestehenden Erweiterungsordner entpacken/ersetzen und die Erweiterung neu laden. Einstellungen bleiben erhalten; ein erneutes Anlegen des bereits authentifizierten NZBKing-Eintrags ist für dieses Update nicht erforderlich.

Deutschsprachiger, eigenständiger Fork von [Tensai75/NZBDonkey](https://github.com/Tensai75/NZBDonkey). **Ursprünglicher Autor: Tensai75.** Namen, Copyright-Hinweise und MIT-Lizenz des Upstreams bleiben erhalten. Der Fork wird von **mbaumgae81** gepflegt und ist kein offizielles Release von Tensai75, Chrome Web Store oder Firefox Add-ons.

## Was dieser Fork zusätzlich kann

Er übergibt den **vollständigen ursprünglichen NZBLNK** (einschließlich `h`, `g`, `d` sowie optional `t` und `p`) an einen NZB-Monkey-Adapter. Dadurch bleiben die für eine serverseitige Suche benötigten Metadaten erhalten, die der normale Suchmaschinen-Pfad von NZBDonkey nicht vollständig weitergibt.

Die genaue Gegenüberstellung zum Original, Ablauf, Fehler- und Abbruchverhalten steht in **[docs/AENDERUNGEN.DE.md](docs/AENDERUNGEN.DE.md)**.

## Installation (Brave/Chrome)

1. Das Asset `NZBDonkey-Monkey-Fork-v1.9.1-chrome.zip` aus [Release v1.9.1-monkey-fork.2](https://github.com/mbaumgae81/NZBDonkey/releases/tag/v1.9.1-monkey-fork.2) herunterladen und optional mit `SHA256SUMS` prüfen.
2. ZIP in einen dauerhaften Ordner entpacken. **Nicht** das ZIP, sondern den entpackten Ordner mit `manifest.json` verwenden.
3. `brave://extensions` (oder `chrome://extensions`) öffnen, oben rechts den Entwicklermodus einschalten und **Entpackte Erweiterung laden** wählen.
4. Den entpackten Ordner auswählen. Die originale NZBDonkey-Erweiterung deaktivieren, damit Links nicht doppelt verarbeitet werden.

Das Release ist eine vorgebaute, manuell zu ladende MV3-Erweiterung: kein npm-Paket, kein Store-Signing und kein automatisches Update. Für ein Update Dateien im **gleichen** entpackten Ordner ersetzen und die vorhandene Erweiterung neu laden; nicht entfernen, damit ihre lokale Identität und Einstellungen erhalten bleiben.

## NZBKing mit Benutzerkonto (ab 1.9.1)

Die Anmeldung aus Upstream-Commit `b52eaf6` von Tensai75 ist übernommen. NZBKing verwendet ein Web-Login mit CSRF-Token (`GET /signin.html`, `POST /signin/`) und Sitzungscookies, keinen hier verifizierten Newznab-API-Key.

1. Ein NZBKing-Konto auf der Website anlegen bzw. vorhandene Zugangsdaten bereithalten.
2. Nach dem Update wird der alte Eintrag **NZBKing** entfernt. Unter **Suchmaschinen** die aktuelle NZBKing-Vorlage erneut hinzufügen; bei einer veralteten Vorlagenliste zuerst deren Aktualisierung auslösen.
3. NZBKing-Benutzernamen und Passwort eintragen, speichern und die Suchmaschine testen. Diese Daten gehören zur Erweiterung, nicht zum Monkey-Adapter oder zu Eweka/SABnzbd.
4. Soll NZBKing vor Monkey suchen, unter dem Monkey-Adapter **Zuerst aktivierte Suchmaschinen, dann NZB Monkey** auswählen. Im Direktmodus werden Browser-Suchmaschinen weiterhin übersprungen.

Die Erweiterung benötigt neu die Berechtigung **Cookies**, um die Anmeldung zu verwenden. Zugangsdaten liegen in den lokalen Erweiterungseinstellungen; sie sind nicht zusätzlich verschlüsselt. Einstellungs-Exporte entsprechend vertraulich behandeln. Sitzungscookie-Werte werden nicht ins Debug-Log geschrieben.

**Prüfstand:** Loginformular und Feldnamen wurden live geprüft; automatisierte Tests prüfen Anmeldung, Fehler und Cookie-Regel-Aufräumen mit isolierten Testantworten. Eine erfolgreiche echte Anmeldung und ein vollständiger NZBKing-Such-/Downloaddurchlauf sind ohne bereitgestelltes Konto nicht verifiziert. Die Monkey-Routingtests bleiben erhalten. Bestehende npm-Audit-Funde der Abhängigkeiten wurden nicht pauschal durch potenziell inkompatible Major-Updates verändert.

## Adapter einrichten

In der Erweiterung zu **General settings → NZB Monkey adapter** gehen. Die im aktuellen Build sichtbaren UI-Bezeichnungen sind derzeit Englisch; die Anleitung erklärt sie auf Deutsch.

- **NZB Monkey verwenden** aktivieren.
- Bei **Adapter-URL** die Basisadresse des Adapters eintragen, etwa `https://adapter.example.invalid` (nur Beispiel; keine echte Adresse).
- Bei **Adapter-Token** den Monkey-Token eintragen. Die Erweiterung akzeptiert ihn mit oder ohne vorangestelltes `Bearer ` und speichert ihn nur lokal in der Erweiterung.
- Der Adapter nimmt `POST /api/queue` entgegen. Sein Token ist nicht das Token der Adapter-Weboberfläche und nicht der API-Key von SABnzbd.

![Reale Einstellungen der gebauten Erweiterung: aktivierter Adapter im Standardmodus „Direkt mit NZB Monkey einreihen“. URL und Token sind bewusst Testwerte; das Passwortfeld zeigt keinen Geheimwert.](docs/bilder/01-monkey-direkt.png)

*Abbildung 1 – echte, isoliert gestartete Release-Erweiterung mit `adapter.example.invalid` und einem nicht echten Testtoken.*

### Modus auswählen

- **Direkt mit NZB Monkey einreihen** ist die Vorgabe und kompatibel zu bisherigen Fork-Installationen: jeder gültige NZBLNK geht direkt an den Server. Browser-Suchmaschinen, Browser-NZB-Prüfung und Browser-Downloadziele werden für diesen Link übersprungen.
- **Zuerst aktivierte Suchmaschinen, dann NZB Monkey** probiert zuerst die normalen, aktivierten NZBDonkey-Suchmaschinen. Eine brauchbare NZB bleibt im Browser und folgt dessen normaler Zielverarbeitung. Nur ohne brauchbares Ergebnis, bei gewöhnlichen Suchmaschinenfehlern oder ohne aktivierte Engine wird der unveränderte vollständige Link genau einmal an Monkey eingereiht. Ein Abbruch bleibt ein Abbruch und löst keinen Fallback aus.

![Reale Einstellungen der gebauten Erweiterung im Modus „Search enabled engines first, then NZB Monkey“. Die Felder enthalten nur sanitisierte Testdaten.](docs/bilder/02-suchmaschinen-zuerst.png)

*Abbildung 2 – derselbe reale isolierte Build im optionalen Suchmaschinen-zuerst-Modus.*

## Wichtig: Wer lädt was herunter?

`202 Accepted` bedeutet nur, dass die **Server-Warteschlange** den Auftrag dauerhaft angenommen hat. NZB Monkey besitzt danach die NNTP-Suche und die serverseitige SABnzbd-Zustellung. Es ist **kein** abgeschlossener Download und keine Browser-NZB. Deshalb für denselben Monkey-gerouteten Link kein SABnzbd-Ziel in NZBDonkey konfigurieren: Browser und Server würden sonst doppelt zustellen. Ein Browser-Suchtreffer bleibt dagegen ausschließlich im normalen Browser-Zielpfad.

## Fehler und Grenzen

`401` steht für abgelehntes Adapter-Token, `403` für verweigerten Zugriff, `404` für einen fehlenden Queue-Endpunkt, `429` für belegt/voll und `422` für einen abgelehnten NZBLNK. Auch ein ungültiger `202`-Antwortkörper oder ein Timeout ist keine bestätigte Annahme. Die Erweiterung fragt die Server-Warteschlange nicht ab und lädt keine von ihr erzeugte NZB herunter.

Die englische Fassung des bisherigen Projekt-README bleibt unter [README.EN.md](README.EN.md).
