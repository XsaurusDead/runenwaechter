# Auftrag: Zauber-Effekte für „Runenwächter 2“ (VR, Meta Quest 3, Three.js/WebXR)

## Ziel
Für jeden der 50 Zauber unten ein Effekt-Paket in stilisiertem Low-Poly-Fantasy-Look (passend zu Quaternius/KayKit):
leuchtend, gut lesbar aus 2–20 m Entfernung, klare Silhouette, kräftige Farben in der Elementfarbe.

## Dateiformat (bitte genau so)
Pro Zauber ein Ordner `<id>/` (id = erste Spalte der Tabelle, Kleinbuchstaben):

1. `<id>.glb` – glTF 2.0 binär, Y nach oben, 1 Einheit = 1 Meter, Ursprung im Mittelpunkt des Effekts
   (Geschosse: Spitze zeigt nach **−Z**, Flugrichtung). Enthält nur die Teile, die der Zauber braucht, als
   getrennte Objekte mit genau diesen Namen:
   - `cast`   – Effekt an der Stabspitze beim Wirken (0,3–0,6 s)
   - `flight` – das fliegende Geschoss (nur Geschosse), als Schleife animiert
   - `impact` – Einschlag/Treffer (0,4–1,0 s)
   - `area`   – Fläche, Wand, Turm, Hülle oder Ring (Schleife; Radius 1 m, wird im Spiel skaliert)
   Animationen als Clips mit demselben Namen wie das Objekt (`cast`, `flight`, `impact`, `area`).
2. Optional `<id>_<teil>.png` – Flipbook (Sprite-Sheet) für Flammen, Rauch, Blitze: 8×8 Bilder à 128×128 px,
   transparenter Hintergrund, gerade Bildzahl, Reihenfolge zeilenweise von links oben.
3. `<id>.json` – kurze Beschreibung: `{ "id": "...", "parts": ["flight","impact"], "frames": {"flight": 64}, "fps": 30, "additive": true }`

## Grenzen für die Quest 3
- höchstens 1.500 Dreiecke pro Teil, höchstens 2 Materialien pro Datei
- Texturen höchstens 512×512, PNG oder WebP; additiv leuchtende Materialien (unlit/emissive), keine Lichter
- keine Physik, keine Partikelsysteme aus Fremd-Engines (Unity/Unreal) – nur Meshes, Knochen-/Form-Animation, Flipbooks
- Dateigröße pro Zauber unter 400 KB

## Zauber (id | Name | Element | Farbe | Art | Größe | Wirkung)
- glutpfeil | Glutpfeil | feuer | #ff7a20 | Geschoss |  | Schneller Feuerschuss
- flammenwoge | Flammenwoge | feuer | #ff7a20 | Kegel vor dem Spieler | Reichweite 7 m | Kurzer Feuerkegel
- eissplitter | Eissplitter | eis | #8fe4ff | Geschoss |  | Drei Splitter, verlangsamen
- frostschild | Frostschild | eis | #8fe4ff | Hülle um den Spieler |  | Blockt Geschosse, halbiert Nahkampf
- funkenschlag | Funkenschlag | sturm | #7ab8ff | Kette von Gegner zu Gegner | Reichweite 24 m | Springt auf zwei Ziele
- windstoss | Windstoß | sturm | #7ab8ff | Kegel vor dem Spieler | Reichweite 8 m | Stößt Gegner zurück
- dornenwurf | Dornenwurf | natur | #7ae06a | Geschoss |  | Dorn, vergiftet über Zeit
- heilendebluete | Heilende Blüte | natur | #7ae06a | Welle um den Spieler | Radius 7 m | Heilt alle im Umkreis
- schattenklinge | Schattenklinge | schatten | #a060e0 | Kegel vor dem Spieler | Reichweite 4.5 m | Naher Hieb mit Lebensraub
- nachtschleier | Nachtschleier | schatten | #a060e0 | Hülle um den Spieler |  | Kurz unsichtbar: Gegner verlieren dich
- sternschnuppe | Sternschnuppe | arkan | #d09aff | Geschoss |  | Zielsuchender Sternfunke
- sternenregen | Sternenregen | arkan | #d09aff | Schlag vom Himmel auf Zielort | Radius 2.4 m | Sterne stürzen auf den Zielort
- hammerwurf | Hammerwurf | feuer | #ff7a20 | Geschoss | Radius 1.4 m | Glühender Hammer mit kleiner Explosion
- runenturm | Runenturm | feuer | #ff7a20 | Turm am Boden | Reichweite 16 m | Kleiner Turm, schießt 7 s
- wasserstrahl | Wasserstrahl | eis | #8fe4ff | Geschoss |  | Durchdringt einen Gegner und bremst kurz
- flutring | Flutring | eis | #8fe4ff | Ring um den Spieler | Radius 5 m | Welle um dich, verlangsamt
- sonnenstrahl | Sonnenstrahl | feuer | #ff7a20 | Kette von Gegner zu Gegner | Reichweite 30 m | Lichtstrahl, trifft sofort
- lichtblitz | Lichtblitz | feuer | #ff7a20 | Ring um den Spieler | Radius 5.5 m | Blendet und betäubt Gegner um dich
- mondsichel | Mondsichel | schatten | #a060e0 | Geschoss |  | Sichel, schneidet durch zwei Gegner
- mondfluch | Mondfluch | schatten | #a060e0 | Mal über dem Gegner | Reichweite 28 m | Ziel nimmt 30 % mehr Schaden, 6 s
- feuerball | Feuerball | feuer | #ff7a20 | Geschoss | Radius 2.6 m | Explodiert und trifft Gruppen
- meteor | Meteor | feuer | #ff7a20 | Schlag vom Himmel auf Zielort | Radius 4 m | Großer Einschlag am Zielort
- eislanze | Eislanze | eis | #8fe4ff | Geschoss |  | Durchbohrt mehrere Gegner
- frostnova | Frostnova | eis | #8fe4ff | Ring um den Spieler | Radius 6 m | Eisring um dich
- kettenblitz | Kettenblitz | sturm | #7ab8ff | Kette von Gegner zu Gegner | Reichweite 30 m | Springt auf 3 Gegner
- donnerschlag | Donnerschlag | sturm | #7ab8ff | Schlag vom Himmel auf Zielort | Radius 2.6 m | Blitz vom Himmel
- heilquell | Heilquell | natur | #7ae06a | Fläche am Boden | Radius 3.2 m | Heilzone für die Gruppe
- steinhaut | Steinhaut | natur | #7ae06a | Hülle um den Spieler |  | 50 % weniger Schaden
- schattenpfeil | Schattenpfeil | schatten | #a060e0 | Geschoss |  | Geschoss mit Lebensraub
- arkanesalve | Arkane Salve | arkan | #d09aff | Geschoss |  | Fünf zielsuchende Pfeile
- flammenwand | Flammenwand | feuer | #ff7a20 | Wand am Boden | Reichweite 14 m | Brennende Linie, 6 s
- glutregen | Glutregen | feuer | #ff7a20 | Geschoss | Radius 1.8 m | Fünf Brandgeschosse im Bogen
- phoenixfunke | Phönixfunke | feuer | #ff7a20 | Geschoss |  | Zielsuchender Funke
- drachenatem | Drachenatem | feuer | #ff7a20 | Dauerstrahl | Reichweite 8 m | Gehaltener Feuerkegel, 2 s
- blizzard | Blizzard | eis | #8fe4ff | Fläche am Boden | Radius 4.5 m | Sturmzone am Zielort, 5 s
- eiswall | Eiswall | eis | #8fe4ff | Wand am Boden | Reichweite 12 m | Barriere, 6 s
- gletscherspeer | Gletscherspeer | eis | #8fe4ff | Geschoss |  | Schwerer Einzeltreffer
- kugelblitz | Kugelblitz | sturm | #7ab8ff | Geschoss |  | Langsame Kugel, zappt die Umgebung
- windklinge | Windklinge | sturm | #7ab8ff | Geschoss |  | Breite, durchschneidende Sichel
- sturmfront | Sturmfront | sturm | #7ab8ff | Kegel vor dem Spieler | Reichweite 10 m | Druckwelle im Kegel
- dornenranken | Dornenranken | natur | #7ae06a | Fläche am Boden | Radius 3 m | Fesselt am Zielort, 3 s
- giftwolke | Giftwolke | natur | #7ae06a | Fläche am Boden | Radius 3.5 m | Giftzone, 6 s
- schwarmruf | Schwarmruf | natur | #7ae06a | Geschoss |  | Vier zielsuchende Glühkäfer
- seelenernte | Seelenernte | schatten | #a060e0 | Schlag vom Himmel auf Zielort | Radius 3.5 m | Explosion, Kills geben Mana
- schattenschritt | Schattenschritt | schatten | #a060e0 | Teleport (Start und Ziel) | Radius 4 m | Teleport bis 12 m
- fluch | Fluch der Schwäche | schatten | #a060e0 | Mal über dem Gegner | Reichweite 30 m | Ziel nimmt 40 % mehr Schaden, 8 s
- arkanerstrahl | Arkaner Strahl | arkan | #d09aff | Dauerstrahl | Reichweite 30 m | Gehaltener Strahl, 2,5 s
- zeitblase | Zeitblase | arkan | #d09aff | Fläche am Boden | Radius 6.5 m | Gegner und Geschosse 70 % langsamer
- runenfalle | Runenfalle | arkan | #d09aff | Falle am Boden | Radius 3.2 m | Falle, explodiert bei Kontakt
- arkanesgeschuetz | Arkanes Geschütz | arkan | #d09aff | Turm am Boden | Reichweite 20 m | Kristallturm, schießt 10 s
