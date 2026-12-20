# Windhain · Runenwächter 2

**36 eigenständige Modelle, 9 vereinfachte Fernstufen und ein gemeinsames GLB-Kit für das offene Grasland.** Alle Modelle sind neu erzeugte, facettierte Geometrie in Metern mit Y nach oben, linearen Vertexfarben und einer Materialgruppe pro Modell. Die Dateien brauchen keine externen Texturen.

## Ansehen

Öffne **Windhain.html** direkt in einem aktuellen Browser mit WebGL 2. Die Galerie funktioniert offline. Ziehen dreht die Kamera, das Mausrad zoomt. Mit den Pfeiltasten wechselst du Modelle. „Wind“ pausiert die Bewegung, „Fernstufe“ zeigt die vereinfachte Form und „GLB“ speichert das ausgewählte Modell. Doppelklick blendet die Bedienung aus oder ein. Auf schmalen Bildschirmen öffnet ☰ die Modellliste.

- [Übersicht aller Modelle](Katalog.png) und [Beispielszene](Windhain.png) zeigen nur die neuen Assets. Die Szene ist eigens für die Galerie arrangiert.
- Die Bilder aus dem Stage-1-Renderer zeigen [Sonnenhof](Test/Hof.png), [Kräuterhaus](Test/Weiler.png) und [Jagdhütte](Test/Jagdhuette.png) im Zusammenspiel mit den bisherigen Assets bei Seed 4711.
- [manifest.json](manifest.json) enthält alle Namen, Dateipfade, Dreieckszahlen, Grenzen im Ruhezustand und den Windtyp. Die Maße gelten für die GLBs vor der Anpassung an die Spielwelt.

## In Version 2 einbauen

Der optionale Patch bezieht sich auf den geprüften Stand von [XsaurusDead/runenwaechter auf main](https://github.com/XsaurusDead/runenwaechter/tree/main/v2). Er ergänzt das bisherige Kit. **Die bestehende Datei stage1.glb wird weiterhin benötigt.** Für das Spiel genügen zwei neue Dateien und die Änderungen des Patches.

1. Kopiere `v2/assets/windhain.glb` und `v2/js/windhain.js` aus diesem Ordner unter denselben relativen Pfaden in deine Arbeitskopie des Spiels.
2. Lege `stage1.patch` im Stammverzeichnis der Arbeitskopie ab. Prüfe dort mit `git apply --check stage1.patch`, ob die Änderungen passen. Wende sie mit `git apply stage1.patch` an. Bei abweichendem Quellstand zeigt der Patch die betreffenden Stellen in `main.js` und `world1.js`.
3. Starte die bisherige WebXR-Anwendung und wähle Ebene 1. Für einen Rückbau auf unverändertem Stand lässt sich der Patch mit `git apply -R stage1.patch` umkehren. Die beiden Zusatzdateien werden dann nicht mehr geladen.

Der Patch lädt das neue Kit beim Spielstart mit. `meadowView` kopiert nur die für die Darstellung benötigten Listen. Es verwendet die vorhandenen Positionen und passt die Abmessungen ausgewählter Modelle an. Der Zufallsgenerator, die Simulation, Kollisionsdaten, Gegner, Möbel und Truhen bleiben erhalten. Die Zierfalle an der Jagdhütte wird seitlich dargestellt, wenn sie weniger als 1,65 m vom Eingang entfernt liegt.

| Bereich | Einsatz im Spiel |
| --- | --- |
| Wiese | Kurzes Gras, Seggen, Silberschwingel, Rohrkolben am Teich, Weizen, drei Blütenarten einzeln und in Gruppen, Farn und Fliegenpilze |
| Gehölze | Hagebutte, Weißdorn, Heckenrose, Weideeiche, Lichtbirke, Blütenkirsche, Silbertanne und abgestorbener Baum |
| Gestein | Zwei mittlere und zwei große Felsen, Kiesel und Trittplatten |
| Dorf | Zaun mit 2,06 m Raster, Laternenpfahl und drei begehbare Außenhüllen mit Boden |
| Freie Ergänzungen | Wurzelstock, Wegweiser, Sonnenmal und Ziehbrunnen sind im Kit registriert. Die Platzierung bleibt frei, damit keine zusätzlichen Hindernisse entstehen. |

Die Zuordnung steht in [windhain.js](v2/js/windhain.js). Pro Karte ersetzen die Modelle eine Auswahl der bisherigen Varianten. Die Kombination mit den übrigen Bäumen, Gräsern und Blumen bleibt erhalten. Die vier freien Ergänzungen heißen `RW_Stump`, `RW_Sign`, `RW_Menhir` und `RW_Well`. Sie können über `instantiate` oder `StaticBatch.add` aus dem geladenen Kit verwendet werden. Eigene feste Hindernisse brauchen bei Bedarf passende Kollisionen in der Spiellogik.

| Haus | Grundriss ohne Dachüberstand | Türmitte im lokalen System (x, z) |
| --- | --- | --- |
| RW_HouseA · Sonnenhof | 6 × 8 m | 0, +4 m |
| RW_HouseB · Kräuterhaus | 6 × 6 m | 0, +3 m |
| RW_HouseC · Jagdhütte | 4 × 6 m | +1, +3 m |

Der Ursprung liegt mittig am Boden. Alle Eingänge liegen auf der positiven Z-Seite und sind 1,24 m breit. Die Einzeldateien enthalten die Gebäudehüllen ohne Einrichtung. Im Spiel stellt das vorhandene Layout die Möbel und Truhen auf.

## Animation und Fernstufen

Die Einzeldateien in **Modelle** und **LOD** enthalten bei beweglicher Vegetation einen acht Sekunden langen Clip `Idle` mit zwei Morph-Zielen. In Three.js über einen AnimationMixer starten und mit der verstrichenen Zeit in Sekunden aktualisieren. In der Galerie laufen die Clips automatisch. Es gibt 19 bewegte Grundmodelle und 8 bewegte Fernstufen. Die abgestorbene Baumvariante bleibt in beiden Stufen starr.

Das gemeinsame **windhain.glb** dient als Bibliothek für `loadKit`. Die 45 benannten Objekte liegen am selben Ursprung. Das Kit verwendet den Wind-Shader des Spiels anstelle der Einzelclips. Die drei gemeinsamen Materialien heißen `RW_Grass`, `RW_Leaves_Crown` und `RW_Solid`. Die Blattbewegung steigt oberhalb von 0,8 m an. Die neuen Büsche erhalten beim Zusammenfassen eigene Ursprünge für die Windphase. Gras und Bäume verwenden das Namensschema `_fern` des bestehenden Renderers.

## Prüfstand

- Khronos glTF Validator für 45 Einzeldateien und das Kit. Keine Fehler oder Warnungen. Schleifen, bewegte Scheitelpunkte, Aufnahme in die Galerie, Modellnamen und Dreieckszahlen wurden geprüft.
- 858 Strahlen durch die drei Türausschnitte. Die Geometrie der Hüllen ließ alle Strahlen passieren.
- Acht Seeds für die visuelle Zuordnung. Zwei vollständige Weltaufbauten mit Three.js 0.180.0 und den vier Original-Kits des Spiels bei unterschiedlicher Detailstufe. Desktop-Renderings des Weltmoduls ohne Gegner, HUD und laufende Spielsimulation. Die Leuchtpunkttextur wurde im isolierten Test ausgelassen.
- Keine Messung auf Meta Quest oder im Mehrspielerbetrieb. Die Galerie hat eine eigene Kamera, Beleuchtung und Schattenberechnung. Sie dient der Modellvorschau.

## Bearbeiten und Quellen

`python Quelle/build.py` erstellt die GLBs und das Manifest neu. Python 3.10 oder höher genügt. `python Quelle/gallery.py PFAD_ZUM_THREE_ORDNER` baut die Offline-Galerie aus den GLBs und einem lokalen Three.js-Paket neu. Verwendet wurde dafür Three.js 0.187.0, dessen MIT-Lizenz in der HTML-Datei enthalten ist. Die PNG-Vorschauen werden separat gerendert.

Die Modell- und Platzierungsregeln stammen aus [layout1.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/layout1.js), [world1.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/world1.js) und [assets.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/assets.js). Die Testbilder enthalten zusätzlich Originalobjekte aus dem Spiel, siehe [Asset-Nachweise des Projekts](https://github.com/XsaurusDead/runenwaechter/blob/main/docs/ASSETS.md). Die vier Original-Kits werden nicht mitgeliefert.

