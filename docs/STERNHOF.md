# Sternhof · Das Magierschloss

**25 Modelle für den Start-Hub von Runenwächter 2.** Der Einbau ersetzt 21 vorhandene Modelle im Schloss und den bisherigen, im Code erzeugten Globus. Drei weitere Gegenstände kommen hinzu. Die Armillarsphäre steht beim Fernrohr auf der Empore, Tintenfeder und Sternenuhr auf dem Schreibtisch im eigenen Zimmer.

## Vorschau

Öffne [Sternhof.html](Sternhof.html) nach dem Entpacken in einem aktuellen Browser mit WebGL 2. Die Galerie funktioniert offline. Ziehen dreht die Kamera, das Mausrad zoomt. Mit den Pfeiltasten wechselst du Modelle, mit „Animation“ pausierst du die Bewegung. „GLB“ speichert das ausgewählte Modell. Ein Doppelklick blendet die Bedienung aus oder ein.

[Katalog aller Modelle](Katalog.png) · [Arrangierte Beispielszene](Sternhof.png) · [Modellmaße und Dreieckszahlen](manifest.json)

Die Aufnahmen aus dem Hub-Renderer zeigen die [Startansicht](Test/Start.jpg), den [Weltenkompass](Test/Globus.jpg), den [Lesetisch](Test/Bibliothek.jpg), die [Ladentheke](Test/Laden.jpg), die [Sternwarte](Test/Sternwarte.jpg) und den [Schreibtisch](Test/Zimmer.jpg).

| Bereich | Modelle |
| --- | --- |
| Bibliothek | Lesetafel, Lesestuhl, Samtfauteuil, Sternentheke, Mondtisch, Galeriebank |
| Schreibstube | Runenpult, Sternenatlas, zwei Bücherstapel, Siegelbrief, Tintenfeder |
| Zauberladen | Drei Tränke, Nebelkessel, Sonnenkelch, Irrlichtkäfig |
| Sternwarte und Halle | Weltenpostament, Weltenkompass, Himmelskranz, Mondfarn, Sternblüte, Armillarsphäre, Sternenuhr |

## Weltenkompass

Der [Globus](Modelle/SH_Globus.glb) hat eine eigene Weltkarte mit Sonnenblume für das offene Grasland, gekreuzten Spitzhacken für die Mine und Flamme für den Höllenschlund. Die Wappen liegen an den Koordinaten aus [progress.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/progress.js). Im Hub steuert die Levelwahl die Drehung. Wolken, Mond, Drachen, Luftschiffe und Leuchtmarker liefert das Spiel. Der Startblick zeigt das Grasland.

Für eine eigene Szene das [Postament](Modelle/SH_D_Pedestal2.glb) am Boden mit Skalierung `(0.76, 0.52, 0.76)` aufstellen und den Globus unskaliert bei `(0, 2.7, 0)` platzieren. Die Kugel hat 1,28 m Radius. Der Ursprung liegt im Mittelpunkt der Kugel. Im Einzelmodell rotiert nur die Kugel in 48 Sekunden um ihre geneigte Achse. Die Galerie zeigt beide Teile gemeinsam. Der Download von Modell 25 enthält den Globus mit Halterung, das Postament ist Modell 19.

## Optional im Spiel installieren

Der Patch ist für die geprüfte Version von [Runenwächter 2](https://github.com/XsaurusDead/runenwaechter/tree/main/v2) gedacht. Das bisherige `hub.glb` und die übrigen Original-Kits bleiben im Spiel. Bei der Erstinstallation passt der Patch nur `v2/js/main.js` und `v2/js/hub.js` an. Die Stationslogik, die Globusmarker und die Kollisionen bleiben erhalten.

1. Kopiere `v2/assets/sternhof.glb` aus diesem Paket in den gleichnamigen Ordner der lokalen Arbeitskopie des Spiels.
2. Prüfe zuerst, ob Sternhof bereits installiert ist. Falls nicht, prüfe, ob `v2/js/main.js` bereits `assets/windhain.glb` lädt. Kopiere **genau eine** der unten genannten Patch-Dateien ins Stammverzeichnis der Arbeitskopie. Erzlicht hat keinen Einfluss auf die Auswahl.
3. Führe dort den passenden Prüf- und Einbaubefehl aus. Wenn die Prüfung wegen eines abweichenden Quellstands scheitert, gleiche die beiden betroffenen Dateien mit dem Patch ab.
4. Starte die bisherige WebXR-Anwendung und betrete das Magierschloss. Der Startblick zeigt den Weltenkompass auf seinem Postament.

**Update von Sternhof mit 24 Modellen** (mit oder ohne Windhain)

Ersetze das bisherige `sternhof.glb` wie in Schritt 1 beschrieben. Der [Update-Patch](globus-update.patch) ändert nur `v2/js/hub.js`.

```sh
git apply --check globus-update.patch
git apply globus-update.patch
```

**Erstinstallation ohne Windhain**

```sh
git apply --check hub.patch
git apply hub.patch
```

**Erstinstallation mit Windhain**

```sh
git apply --check hub-nach-windhain.patch
git apply hub-nach-windhain.patch
```

Für den Rückbau auf unverändertem Quellstand nutze `git apply -R` mit dem Dateinamen des angewandten Patches. Die Galeriedatei, Vorschauen, Einzelmodelle und Generatoren werden für das Spiel nicht benötigt.

## Modelle und Bewegung

Die 25 einzelnen GLBs in **Modelle** verwenden Meter, Y nach oben, Vertexfarben und bei Bedarf selbstleuchtende Materialteile. Sie benötigen keine externen Texturen. Sieben Dateien enthalten einen acht Sekunden langen `Idle`-Clip. Dazu gehören die Pflanzen, die Armillarsphäre, die Sternenuhr, der Kessel, der Käfig und der Kronleuchter.

Das gemeinsame Kit **sternhof.glb** ist für die Funktion `loadKit` ausgelegt. Die 25 benannten Objekte mit dem Präfix `SH_` teilen sich den Ursprung. Der Hub bewegt die Pflanzen, die Himmelsringe, die Partikel der Sanduhr, das Irrlicht und die Kesselfunken über seine Aktualisierungsschleife. Der Kronleuchter bleibt im Hub fest, damit die vorhandenen Kerzenflammen an ihrem Platz sitzen. Die Pendelbewegung ist in der Einzeldatei und in der Galerie sichtbar. Die schwebenden Atlanten und der Globus übernehmen die Bewegungen des Spiels.

## Prüfung und Bearbeitung

Alle 26 GLB-Dateien wurden mit dem Khronos glTF Validator und dem Three.js-Loader geprüft. Die Animationstests vergleichen Anfang, Bewegung und Schleifenende. Alle drei Patch-Varianten wurden an lokalen Quellkopien geprüft. Die Hub-Bilder stammen aus einem isolierten Desktop-Rendering mit Three.js 0.180.0 und den Original-Kits. Ein vollständiger Spieltest im Headset und eine Messung der Quest-Bildrate stehen aus.

`python Quelle/build.py` erstellt die Modelle, das Kit und das Manifest neu. Python 3.10 oder höher genügt. `python Quelle/gallery.py PFAD_ZUM_THREE_ORDNER` baut die Galerie aus den GLBs und einem lokalen Three.js-Paket. Verwendet wurde dafür Three.js 0.187.0. Die MIT-Lizenz ist in der Galerie enthalten. Die Vorschauen werden separat gerendert. Die eingebettete [Weltkarte](Quelle/Weltkarte.jpg) hat 2048 × 1024 Pixel. Optional lässt sie sich mit Node.js und `node Quelle/karte.cjs PFAD_ZU_NODE_MODULES/@napi-rs/canvas` vor dem Modellbau neu erzeugen.

Grundlage für Platzierung und Anschlüsse waren [hub.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/hub.js), [assets.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/assets.js) und [main.js](https://github.com/XsaurusDead/runenwaechter/blob/main/v2/js/main.js). Die Hub-Aufnahmen enthalten zusätzlich vorhandene Spielobjekte. Die [Quellen des Projekts](https://github.com/XsaurusDead/runenwaechter/blob/main/docs/ASSETS.md) dokumentieren deren Herkunft. Die Original-Kits werden nicht mitgeliefert.

