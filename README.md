# Ultimate Mahjong

Mahjong für Handy, Tablet und PC. Ohne Werbung, ohne Käufe, ohne Anmeldung – und nach dem ersten Öffnen auch ohne Internet.

**▶ Spielen: https://somecoder3.github.io/UltimateMahjong/**

## Auf dem Handy installieren

**Android (Chrome):** Link öffnen → „Installieren“ antippen. Erscheint der Knopf nicht: Menü **⋮** → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.

**iPhone/iPad (Safari):** Link öffnen → Teilen-Symbol → „Zum Home-Bildschirm“ → „Hinzufügen“.

## Was drin ist

| Spielart | Kurz erklärt |
|---|---|
| Klassisch | Freie Paare finden |
| Triple Mahjong | Drei gleiche in einer Ablage mit 7 Plätzen sammeln |
| Vier Flüsse | Paare mit einer Linie mit höchstens zwei Ecken verbinden |
| Zaubersteine | Eis, Schlösser und Schlüssel, Gold, Blitze, Knallfrösche |
| Mahjong-Memory | Merken und aufdecken |
| Paar-Ablage | Paare sammeln mit nur 4 Plätzen |
| Schiebe-Mahjong | Reihen verschieben, bis sich Gleiche sehen |
| Verdeckte Steine | Nur freie Steine zeigen ihr Bild |
| Summe 10 | Zwei Zahlen ergeben 10 |
| Drillinge | Drei gleiche freie Steine auf einmal |
| Zeitrausch | Jedes Paar bringt Extrazeit |
| Fallende Steine | Verbinden mit Schwerkraft |

- **Reise** mit endlos vielen Leveln, **Tagesrätsel** mit Kalender, ein **Garten**, der mit jedem Stern wächst, 24 Erfolge
- 36 Bretter und endlos viele Zufallsbretter; ausgeteilte und gemischte Bretter sind immer lösbar
- 7 Steinbilder, 6 Steinfarben (auch „Hoher Kontrast“), 11 Hintergründe, 4 Schriftgrößen
- Unbegrenzte Tipps, Zurücknehmen und Mischen; automatischer Tipp, entspanntes Spielen ohne Zeit und Punkte
- Zoomen mit zwei Fingern, Hoch- und Querformat, automatisches Speichern

## Datenschutz

Die App lädt nichts von fremden Servern (per Content-Security-Policy gesperrt) und sendet keine Spieldaten. Spielstand und Name liegen nur im Browser des Geräts. Gehostet wird sie bei GitHub Pages; GitHub verarbeitet beim Abruf wie jeder Webserver technische Zugriffsdaten.

## Entwicklung

Reines HTML, CSS und JavaScript, keine Abhängigkeiten, kein Build.

```sh
npm start                  # http://localhost:8123/UltimateMahjong/
npm test                   # Spiellogik prüfen
npm run release 1.0.1      # Version erhöhen, dann committen und pushen
```

Die Version muss bei jeder Änderung steigen, sonst bekommen installierte Apps das Update nicht.

## Lizenz

Code: MIT. Schriftzeichen auf den Steinen: aus Noto Serif JP, SIL Open Font License 1.1 (siehe `LICENSE-FONT.txt`).
