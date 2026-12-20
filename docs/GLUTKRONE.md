# Glutkrone · Stage 3 · Der Höllenschlund

**36 Modelle, 7 vereinfachte Varianten und ein gemeinsames Kit für Runenwächter 2.** 17 der 36 Einzelmodelle und drei der vereinfachten Varianten enthalten einen achtsekündigen `Idle`-Clip.

## Vorschau

Öffne nach dem Entpacken [Glutkrone.html](Glutkrone.html) in einem aktuellen Browser mit WebGL 2. Die Galerie läuft offline. Ziehen dreht die Ansicht. Zum Zoomen das Mausrad verwenden. Mit den Pfeiltasten wechselst du Modelle, mit „Animation“ pausierst du die Bewegungen. Ein Doppelklick blendet die Bedienung aus oder ein. Das Zeichen ∿ markiert Modelle mit einem Clip. „GLB“ speichert die angezeigte Variante.

[Katalog](Katalog.png) · [Arrangierte Beispielszene](Glutkrone.png) · [Maße und Animationsdaten](manifest.json)

Die Aufnahmen aus dem Weltmodul zeigen den [Startblick](Test/Start.jpg), das [Ankunftstor](Test/Ankunft.jpg), die [Fundstücke](Test/Fundstuecke.jpg), die [Drachenschmiede](Test/Schmiede.jpg), den [Damm](Test/Damm.jpg), einen [Lavafall](Test/Lavafall.jpg), die [Arena](Test/Arena.jpg) und die [geöffnete Jadepforte](Test/Heimkehr.jpg). Das Diorama in der Galerie ist eine eigene Anordnung.

## Modelle

| Bereich | Bestandteile |
| --- | --- |
| Azgoroths Halle | Tor der Verbannung, Jadepforte, Drachenbogen, Schlund des Drachen, Azgoroths Thron, Lavabastion |
| Feuerwache | Glutlanze, Opferfeuer, Aschenbanner, Bannstein, Höllenkette, Seelenlaterne |
| Vulkangestein | Basaltwehr, Spaltpfeiler, Basaltsaum, Dornenfels, Schmelzzapfen, Obsidianscherben |
| Am Lavasee | Lavascholle, Glutfontäne, Rauchschlot, Blutquarz, Feuerlilie, Drachenrippen |
| Verlorene Expedition | Verfluchter Schädel, geborstene Quader, zerbrochene Urne, Schuppenhelm, gebrochene Klinge, Drachenwacht |
| Drachenschmiede | Herzaltar, Schmiedeherr, Stahlamboss, Glutbrut, Opferschale, Sonnenfessel |

## Optionaler Einbau in Version 2

1. Kopiere [glutkrone.glb](v2/assets/glutkrone.glb) unter dem Pfad `v2/assets/glutkrone.glb` in deine lokale Arbeitskopie von [Runenwächter](https://github.com/XsaurusDead/runenwaechter). Behalte die bisherigen Kits.
2. Lege [stage3.patch](stage3.patch) im Stammverzeichnis der Arbeitskopie ab. Prüfe dort mit `git apply --check stage3.patch`, ob die beiden Quelldateien passen. Bei Erfolg wende den Patch mit `git apply stage3.patch` an. Falls die Prüfung einen abweichenden Stand meldet, vergleiche die betroffenen Abschnitte mit dem Patch.
3. Starte die bisherige WebXR-Anwendung und betrete Ebene 3. Vom Ankunftsfelsen aus siehst du die beiden Banner vor dem Drachenbogen. Rechts liegt die Schmiede. Nach dem Sieg erscheint die grüne Jadepforte.
4. Zum Rückbau auf unverändertem Stand nutze `git apply -R stage3.patch`. Danach lädt Ebene 3 das Kit nicht mehr.

Der Patch ändert nur `v2/js/level3.js` und `v2/js/world3.js`. Er setzt die im geprüften Hauptmodul vorhandene Übergabe von `loadKit` an den Level-Loader voraus. Windhain, Erzlicht und Sternhof sind unabhängig einsetzbar. Die Galerie, Einzeldateien und Generatoren werden zur Laufzeit im Spiel nicht benötigt.

### Was sich in der Halle ändert

- Der violette Ankunftsbogen ersetzt `ArchGothic`. Die Jadepforte ersetzt den Basaltrahmen des Ausgangs. Die Portalflächen, das Öffnen nach dem Sieg und die Bossphasen steuert das Spiel.
- Alle zehn Fackeln sowie `Skull`, `Bricks` und `Pot1Broken` erhalten neue Modelle. Die sieben Deckungsgruppen skalieren mit Radius und Höhe aus dem Layout. Randsteine und Deckenzapfen verwenden eigene Varianten.
- Die zwölf großen der 22 Lavafälle bekommen Drachenköpfe. Alte Lavaflächen, Risse, Glutpartikel und Gefahrenbereiche bleiben aktiv. Hinter der Arena stehen der Thron und zwei Türme. Die Sonnenfesseln drehen sich an den Ketten.
- Der Bogen überspannt den südlichen Damm. Auf der Felsinsel und am Start liegen weitere Funde. Die Schmiede steht als Kulisse auf einem eigenen Felssims außerhalb des begehbaren Bereichs. Ei, Schild und Werkzeuge sind Dekoration. Der Patch fügt keine Beute, Kollisionen oder Interaktionen hinzu. Die Kreaturen und Azgoroth bleiben die Modelle des Spiels.
- Unter `Q = 0.7` verwendet der Patch vereinfachte Varianten für Drachenkopf, Turm, Fackel, Kette, beide Deckungsformen und Schmelzzapfen. Die Schmiede und einige Randdetails entfallen, im See stehen weniger Schollen und Fontänen. Die Einstellung gilt beim Aufbau der Welt.

## Aufbau und Bearbeitung

Die GLBs verwenden Meter, Y nach oben, Vorderseite +Z, Vertexfarben und bei Bedarf selbstleuchtende Materialteile. Externe Texturen sind nicht nötig. Die Modelle in **Modelle** und **LOD** lassen sich einzeln importieren. Der Ursprung liegt meist unten mittig. Ketten, Laternen und Zapfen hängen am oberen Ursprung. Das Sonnenrad dreht sich um seinen Mittelpunkt. Beim Drachenkopf liegt der Ursprung auf Höhe des Mauls. Die Deckungsmodelle und der Randstein sind in der Grundform einen Meter hoch und werden im Spiel separat in Höhe und Breite skaliert.

Im Sammel-Kit liegen alle 43 Objekte mit Präfix `GK_` für `loadKit` am selben Ursprung in ihrer Grundpose. Der Patch fasst sie in acht Bereichsnetzen zusammen. Ein gemeinsamer Shader animiert die beweglichen Teile anhand von Drehpunkten, Achsen und Zeitversatz. Er reagiert auch auf die Hitze der Bossphasen. Die Einzelmodelle verwenden stattdessen glTF-Animationen für einen AnimationMixer. Das Manifest enthält Geometriegrenzen in Grundpose, Dreieckszahlen und Bewegungsparameter. Bei geänderten Drehpunkten oder Bewegungsgeschwindigkeiten auch die Tabelle `GK` in `world3.js` anpassen.

`python Quelle/build.py` erstellt die Modelle, das Kit und das Manifest neu. Python 3.10 oder höher genügt. `python Quelle/gallery.py PFAD_ZUM_THREE_ORDNER` baut die Galerie mit einem lokalen Three.js-Paket. Verwendet wurde Three.js 0.187.0, dessen MIT-Lizenz in der Galerie steht. Die Vorschaubilder werden separat gerendert.

## Prüfung und Quellen

Alle 44 GLB-Dateien wurden mit dem Khronos glTF Validator und dem Three.js-Loader geprüft. Die 20 Clips wurden auf Bewegung und Übereinstimmung von Anfang und Ende getestet. 900 Teststrahlen prüften den mittleren Durchgang der drei Torbögen. Der Patch wurde auf die geprüften Originaldateien angewendet. Das isolierte Weltmodul lief in Three.js 0.180.0 mit vier Seeds und zwei Qualitätsstufen einschließlich Phasenwechsel, Portalereignis und Reset. Die Desktop-Aufnahmen verwenden Seed 9031 ohne Gegner und HUD. Ein vollständiger Spieldurchlauf im Headset, Mehrspielerbetrieb und Framerate-Messungen auf Quest stehen aus.

Grundlage für die Platzierung waren [layout3.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/layout3.js), [world3.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/world3.js), [level3.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/level3.js), [main.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/main.js) und [assets.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/assets.js). Die Modelle wurden für dieses Paket prozedural erstellt. Die Testbilder enthalten auch die ursprüngliche Umgebung des Spiels.
