# Runenwächter

Ein Zauber-Dungeon-Crawler in VR für die **Meta Quest** (WebXR), der auch im Browser mit der Maus spielbar ist.
Du zeichnest Runen mit dem Controller in die Luft und wirkst damit Zauber. Damit kämpfst du dich durch Dunkelwald, Burg und Kristallgruft.

**Spielen:** https://xsaurusdead.github.io/runenwaechter/

Öffne den Link im Browser deiner Quest und tippe auf „In VR spielen“.

## Steuerung

| | Meta Quest | Browser |
|---|---|---|
| Zaubern | Abzug halten, Form zeichnen, loslassen | Linke Maustaste halten, Form über dem Ziel zeichnen |
| Arkaner Pfeil | Abzug kurz tippen | Klicken |
| Laufen | Linker Stick | WASD |
| Drehen | Rechter Stick (30°-Schritte) | Q/E oder rechte Maustaste ziehen |
| Zauberbuch | Nach unten schauen | Taste B |

## Zauber

| Geste | Zauber | ab Stufe |
|---|---|---|
| Kurz tippen | Arkaner Pfeil | 1 |
| Kreis | Feuerball | 1 |
| Zickzack | Kettenblitz | 2 |
| V | Frostwelle | 3 |
| Dreieck | Heilung | 4 |
| Quadrat | Meteor | 6 |

## Technik

Reines HTML + JavaScript-Module, ohne Build-Schritt. Three.js 0.180 wird über jsDelivr geladen.

| Datei | Inhalt |
|---|---|
| `js/main.js` | Renderer, Steuerung (VR + Browser), Wellen, Fortschritt, Truhe/Schrein/Portal |
| `js/gestures.js` | Gestenerkennung (vereinfachter $1-Recognizer + Eckenzählung) |
| `js/spells.js` | Zauberdefinitionen und Wirkung |
| `js/entities.js` | Gegner, Geschosse, Beute |
| `js/world.js` | Die drei Gebiete |
| `js/fx.js` | Partikel, schwebende Texte, Blitzstrahlen |
| `js/ui.js` | HUD, Zauberbuch, Ansagen |
| `js/audio.js` | Synthetische Soundeffekte (Web Audio) |

Lokal testen: `python3 -m http.server` im Ordner starten und `http://localhost:8000` öffnen.
