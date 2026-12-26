# Runenwächter 2

Ein Zauber-Abenteuer in VR für die **Meta Quest** (WebXR), allein oder online mit bis zu 4 Spielern; im Browser geht es auch mit Maus und Tastatur.
Ihr zeichnet Runen in die Luft, wirkt damit Zauber und kämpft euch vom Magierschloss aus durch fünf Ebenen: das Windhain-Grasland, das Frostschloss im Gletschertal, die Erzlicht-Kohlemine, die versunkene Sonnengrab-Wüste tief unter der Erde und den Höllenschlund mit dem Endboss.

**Spielen:** https://xsaurusdead.github.io/runenwaechter/ (leitet auf `/v2/` weiter)

Konzept und Entwicklungsverlauf in [docs/DESIGN.md](docs/DESIGN.md), Asset-Quellen in [docs/ASSETS.md](docs/ASSETS.md).

## Was es gibt

- **Magierschloss** als Startpunkt: zwei Stockwerke mit fünfzehn Räumen. Weltenglobus in der großen Bibliothek, ein eigenes Schlafzimmer für jeden Spieler, Zauberladen, Stabmacherei und Kostümschneiderei mit Händlern, Ruhmeshalle, Museum der Kreaturen, Kaminsalon mit Zauberschach, Sternwarte, Wintergarten und einem Übungssaal, in dem man jeden Zauber an Strohpuppen ausprobieren kann. Fast alles lässt sich anfassen (rechter Abzug), eine Karte zeigt alle Räume.
- **10 Magier** mit je 6 Skins, Zauberstäbe, Anhänger und Leuchtspuren, **30 findbare Zauber** und Erfolge mit Belohnungen.
- **Fünf Ebenen** mit Bossen und Nebel nach 15 Minuten, verbunden zu einer Reise: durch das Portaltor des Graslands ins Frostschloss, durch einen alten Mineneingang in der Wand der Schlossarena in die Kohlemine, durch einen rot glühenden Durchgang in die versunkene Wüste und durch den einstürzenden Boden der großen Pyramide in den Höllenschlund. Grasland, Frostschloss, Mine und Wüste werden bei jedem Run neu gewürfelt, mit je vier Stimmungen (Grasland: Sommertag, Mondnacht, Herbstabend, Gewitter; Frostschloss: Frosttag, Polarnacht, Schneesturm, Sonnenfinsternis; Mine: Alte Förderstrecke, Glutschacht, Verfallene Stollen, Nebelgrube; Wüste: Sonnengrotte, Sternenhöhle, Sandsturm, Glutsand). Im Frostschloss brecht ihr drei Frostsiegel, bevor ihr gegen Hrimgar, den Frostkoloss, kämpft; in der Wüste erweckt ihr drei Sonnensteine in den Pyramiden, um in der großen Pyramide Kheret, den Skarabäuskönig, zu stellen.
- **Drei Spielstände:** Nach dem Namen wählst du im Hauptmenü einen von drei Speicherplätzen, zum Beispiel einen für dich allein und einen für die Runden mit Freunden. Plätze lassen sich umbenennen und einzeln löschen.
- Musik für Menü, Schloss, jede Ebene und jeden Boss, Sprachchat in der Nähe, Holo-Karte mit den Truhen, Einstellungsmenü im Spiel.

## Mit Freunden spielen

1. Im Hauptmenü auf **„Mehrspieler“** tippen.
2. Eine **öffentliche Lobby** aus der Liste wählen, mit einem **Code** einer privaten Lobby beitreten oder selbst eine Lobby erstellen (bis 4 Spieler).
3. Danach mit **„In VR spielen“** oder **„Im Browser spielen“** ins Schloss. Der Sprachchat startet mit der Lobby.

Die Verbindung läuft direkt zwischen den Geräten (WebRTC über PeerJS), ein eigener Server ist nicht nötig. Wer später kommt, kann mitten im Run dazustoßen.
In wenigen sehr strengen Netzwerken (manche Firmen- oder Mobilfunknetze) klappt die direkte Verbindung nicht.

## Steuerung

| | Meta Quest | Browser |
|---|---|---|
| Zaubern | Abzug rechts halten, Rune zeichnen, zielen und loslassen | Linke Maustaste halten, Rune zeichnen, loslassen |
| Basiszauber | ein einzelner Strich oder ein Winkel | Strich oder Winkel; rechte Taste wirkt den ersten Basiszauber, 1–6 Schnellzauber |
| Laufen | linker Stick, eindrücken = Sprint | WASD, Umschalt = Sprint |
| Drehen / Umsehen | rechter Stick | Maus (Klick fängt den Zeiger, Esc gibt ihn frei) |
| Springen | A | Leertaste |
| Skilltree · Einstellungen und Pause · Dash | Y · X · B | Tab · Esc oder O · C |
| Flugbesen auf und ab · steigen und sinken · Schub | linker Griff · rechter Stick · linken Stick drücken | V · Leertaste und X · Umschalt |
| Holo-Karte | rechten Stick drücken | K |
| Leben, Ausdauer, Mana | linken Abzug halten (Armschiene) | – |
| Tränke | links vom Gürtel greifen, Korken ziehen, zum Mund kippen | H / M, ablegen mit G / B |

## Technik

Reines HTML + JavaScript-Module ohne Build-Schritt. Three.js 0.180 und PeerJS 1.5.5 kommen über jsDelivr.
Das Spiel liegt in `v2/` (`v2/index.html`, Module in `v2/js/`, Modelle und Musik in `v2/assets/`), die Oberflächen-Grafik in `sternensiegel/`, Werkzeuge für die Asset-Aufbereitung in `tools/`.
Der Host simuliert die Welt (`v2/js/sim.js`), alle Geräte bauen sie aus demselben Seed nach.

Lokal testen: im Hauptordner `python3 -m http.server` starten und `http://localhost:8000/v2/` öffnen.
