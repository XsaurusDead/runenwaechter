# Erzlicht · Runenwächter 2

**48 Modelle für die verlassene Kohlemine, neun vereinfachte Varianten und ein gemeinsames GLB-Kit.** Öffne [Erzlicht.html](Erzlicht.html) in einem aktuellen Browser mit WebGL 2. Die Galerie läuft offline. Mit der Maus drehen und zoomen, mit den Pfeiltasten wechseln, über „Animation“ pausieren. Doppelklick blendet die Bedienung aus oder ein. Das Zeichen ∿ markiert Modelle mit einem Idle-Clip. Über „GLB“ lässt sich die jeweils sichtbare Variante speichern.

[Modellkatalog](Katalog.png) · [Inszenierte Beispielszene](Erzlicht.png) · [Abmessungen, Dreiecke und animierte Teile](manifest.json)

Die Beispielszene zeigt auch Maschinen und Dekoration, die sich frei platzieren lassen. Die vier Bilder aus dem Spielrenderer zeigen die [Einfahrt](Test/Einfahrt.png), [Verladestation](Test/Station.png), [Vorräte](Test/Vorraete.png) und das [geöffnete Portal](Test/Portal.png) mit dem Weltgenerator des Spiels und Seed 4711.

## Inhalt

| Bereich | Modelle |
| --- | --- |
| Fels und Erz · 12 | Schiefer, Bruchfels, Schotter, Stollenbruch, Glanzkohle, Goldflöz, Kalkspitzen, Tropfzapfen, Geisterquarz, Basaltsäule, Glühschirme, Knochenfund |
| Förderung · 8 | Gleis, gebrochenes Gleis, Drehscheibe, Lore, Ladung, Prellbock, Erzkarre, Hanfseil |
| Ausrüstung · 8 | Grubenholz, Balkenbruch, Leiter, Werkzeuge, Fass, Eimer, Erzkiste, Lasthaken |
| Licht und Zeichen · 8 | Weißlicht, Altlicht, Druckplatte, Dampfrohr, Sperre, Wegweiser, Portalbogen, Feuerkorb |
| Bauwerke · 6 | Stollenrahmen, Förderkorb, Dampfwinde, Schieferwand, Amethystdruse, Felsbohrer |
| Fundstücke · 6 | Erzproben, Schichtmarken, Helm, Brotzeit, Kerzen, Grubenkompass |

## Optionaler Einbau in Version 2

Der Patch ist auf den geprüften Stand von [XsaurusDead/runenwaechter auf main](https://github.com/XsaurusDead/runenwaechter/tree/main/v2) abgestimmt. Er funktioniert unabhängig von Windhain. Er verändert die Ladefunktion in `v2/js/level2.js` und die Darstellung in `v2/js/world2.js`. Die Simulation, Kartenberechnung, Ereignisse und Kollisionsregeln bleiben im Originalcode.

1. Kopiere `v2/assets/erzlicht.glb` aus dem Paket unter demselben Pfad in die lokale Arbeitskopie des Spiels. Die bisherigen Kits einschließlich `stage2.glb` bleiben im Projekt.
2. Lege `stage2.patch` im Stammverzeichnis der Arbeitskopie ab. Prüfe dort mit `git apply --check stage2.patch`, ob der Quellstand passt. Bei Erfolg wende ihn mit `git apply stage2.patch` an. Bei Abweichungen zeigt der Patch die betroffenen Stellen.
3. Starte die bisherige WebXR-Anwendung und wähle Ebene 2. Vergleiche die weißen Weglampen mit den grünen Lampen der alten Stollen. Prüfe bei Bedarf den Unterschied zwischen hoher und niedriger Qualität.
4. Zum Rückbau lässt sich der unveränderte Patch mit `git apply -R stage2.patch` wieder entfernen. Danach lädt das Spiel die zusätzliche GLB-Datei nicht mehr.

### Automatische Platzierung und freie Bausteine

Der Patch ordnet alle 29 Bausteine aus dem ursprünglichen Minen-Kit lokal den neuen Varianten zu. Auch Kiste, Eimer und Fass, Prellbock, Sperrschild und Richtungspfeil erhalten eigene Modelle. Jeder vierte neue Türstock bekommt einen verstärkten Rahmen. Auf den vorhandenen Kisten liegen abwechselnd die sechs Fundstücke. Die Anordnung hängt von der jeweiligen Karte ab.

Sechs Ergänzungen sind zur freien Platzierung registriert. Dadurch bleiben Laufwege und Gefahrenbereiche frei. Nutze in der gepatchten Funktion `buildWorld2` vor dem Zusammenfassen der Geometrie etwa `model('Geode', x, 0, z, rot, 1)`. Außerhalb dieser Funktion tragen alle Namen das Präfix `EL_`. Bei zusätzlichen begehbaren oder massiven Objekten müssen Kollisionen und gegebenenfalls Interaktionen zum Layout hinzugefügt werden.

| Kit-Name | Geeigneter Standort |
| --- | --- |
| EL_Foerderkorb | Hohe Schachtkammer mit Platz für das Tragseil |
| EL_Dampfwinde | Seitenbucht der Verladestation |
| EL_Bohrer | Abbaufront oder eingestürzter Stollen |
| EL_Felswand | Wandverkleidung oder Kulisse außerhalb des Laufwegs |
| EL_Geode | Seitennische der Wächterhalle |
| EL_Feuerkorb | Rastplatz oder Werkstatt |

## Technische Angaben

- Die Einzeldateien in **Modelle** und **LOD** verwenden Meter, Y nach oben, Vertexfarben und bei Bedarf selbstleuchtende Materialbereiche. Sie brauchen keine externen Texturen. Das Manifest enthält die Grenzen der Geometrie im Ruhezustand.
- Das Gleis läuft auf der lokalen Z-Achse, ist 2,40 m lang und hat 0,72 m Schienenmittenabstand. Die Lorenfront zeigt nach −Z. Die Ladung wird mit derselben Transformation wie die Lore platziert. Das Dampfrohr bläst nach −Z aus 1,15 m Höhe. Grubenlampen, Ketten und Tropfzapfen verwenden einen Aufhängepunkt oben.
- 12 Grundmodelle und drei vereinfachte Varianten besitzen einen nahtlosen achtsekündigen Clip `Idle` mit beweglichen Unterobjekten. Die Galerie spielt diese Clips ab, etwa für Schwungrad, Bohrer, Pendel, Flammen und frei schwebende Kristallsplitter. Das Ventil bewegt sich leicht, während die Auslösung des Dampfstrahls dem Spiel überlassen bleibt.
- **erzlicht.glb** ist die Bibliothek für `loadKit`. Alle 57 Objekte liegen am selben Ursprung. Das Kit enthält die Grundposen. Der Einbau-Patch erhält die Vertexfarben bei der Lichtberechnung, verwendet die vorhandenen Gebietsnetze und ergänzt im Shader das Pendeln der Ketten und Lampen sowie sanft pulsierende Leuchtfarben. Einzelclip-Bewegungen wie das Drehen des Bohrers oder des Portalsiegels erfordern die jeweilige Einzeldatei mit AnimationMixer. Die Lorenfahrt, das Umkippen, der Steinschlag, die Dampfstöße und das Öffnen des Portals steuert weiterhin das Spiel.
- Bei `Q < 0.7` wählt der Patch die neun vereinfachten Varianten für das gesamte Level. Die vorhandene Entfernungsprüfung der Gebiete bleibt bestehen. Das spart Geometrie bei niedrigeren Grafikeinstellungen.

## Geprüfter Stand

Alle 58 GLBs wurden mit dem Khronos glTF Validator und dem Three.js-Loader geprüft. Die 15 Clips wurden auf sichtbare Transformationsänderungen und gleiche Anfangs- und Endstellung getestet. 900 Strahlen prüften den mittleren Durchgang von Stollenrahmen, Portal und Förderkorb. Die Galerie wurde separat im Desktop-Browser gerendert.

Das Testprojekt verwendete Three.js 0.180.0 aus dem Spiel und die Original-Kits. Vier Weltaufbauten mit den Seeds 4711, 49, 877 und 4032 liefen mit zwei Qualitätseinstellungen. Die Tests riefen Ereignisse für Loren, Dampf, Steinschlag, Bohlen und Portal sowie den Reset auf. Die Aufnahmen zeigen das isolierte Weltmodul ohne Gegner, HUD und Ton. Tests im Headset, Mehrspielerbetrieb und Framerate-Messungen auf Quest stehen aus.

## Bearbeiten

`python Quelle/build.py` erzeugt die GLBs und das Manifest mit Python 3.10 oder höher. `python Quelle/gallery.py PFAD_ZUM_THREE_ORDNER` baut die Offline-Galerie mit einer lokalen Kopie von Three.js neu. Verwendet wurde dafür Three.js 0.187.0, dessen MIT-Lizenz in der Galerie enthalten ist. Die PNG-Vorschauen werden separat gerendert.

Die neuen Modelle wurden prozedural erstellt. Grundlage für Maße und Einbau waren [layout2.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/layout2.js), [world2.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/world2.js), [level2.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/level2.js), [assets.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/assets.js) und [stage2.glb](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/assets/stage2.glb). Die Testbilder enthalten zusätzlich vorhandene Spielobjekte, siehe [Asset-Nachweise](https://github.com/XsaurusDead/runenwaechter/blob/main/docs/ASSETS.md). Die Original-Kits sind nicht Teil des Archivs.

