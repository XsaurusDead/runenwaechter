# Assets: Quellen und Lizenzen

Alle fremden Assets sind **CC0 (Public Domain)** und dürfen frei verwendet werden. Die Rohpakete liegen nicht im
Repository; `tools/assets/fetch_assets.sh` lädt sie, `tools/assets/kit.py` baut daraus mit Blender die Spieldateien.

| Paket | Urheber | Bezug über | Verwendung |
|---|---|---|---|
| Medieval Village MegaKit | Quaternius | github.com/chibifire-stages/quaternius-stage (OpenUSD-Kopie) | Fachwerkhäuser, Türen, Fenster, Dächer, Zäune, Wagen |
| Fantasy Props MegaKit | Quaternius | wie oben | Laternen, Tränke, Bücher, Regale, Kronleuchter, Truhen, Schlüssel, Münzen |
| Stylized Nature MegaKit | Quaternius | github.com/tilakpatell/tilakverse-assets (Original-glTF) | Bäume, Büsche, Gras, Blumen, Felsen, Wegsteine, Pilze |
| Ultimate Modular Ruins | Quaternius | quaternius-stage | Bögen, Säulen, Mauern für Turm, Schloss und Mine |
| Modular Dungeon, Medieval Dungeon | Quaternius | quaternius-stage | Schlossböden, Wände, Fackeln, Teppiche |
| Ultimate Monsters, Animated Monster, Cute Monsters | Quaternius | quaternius-stage (ohne Animation), github.com/511action/descent-3d-assets (Dämon, Ork mit Animation) | Gegner und Bosse |
| Easy Enemies, Ultimate Animated Animals | Quaternius | github.com/trebeljahr/quaternius-showcase (GLB mit Animation) | Spinne, Ratte, Schlange, Wespe, Frosch, Wolf, Hirsch, Fuchs, Reh |
| Modular Character Outfits Fantasy, Universal Base Characters, Universal Animation Library 1+2 | Quaternius | quaternius-stage, tilakverse-assets | Spielerfiguren und ihre Animationen |
| Character Pack Skeletons, Adventurers | Kay Lousberg (KayKit) | github.com/KayKit-Game-Assets | Skelett-Gegner der Mine |
| Dungeon Remastered, Furniture Bits | Kay Lousberg (KayKit) | github.com/KayKit-Game-Assets | Ergänzende Möbel und Requisiten |

Quaternius: https://quaternius.com · KayKit: https://www.kaylousberg.com

## Selbst gebaut (Blender)

Fertig (`tools/assets/custom.py` → `v2/assets/custom.glb`): drei Zauberstäbe, Trankflasche mit Korken, Armschiene,
Zauberrolle, Laternenpfahl.

Folgt in den Bauphasen: Minen-Bausatz (Stollen, Stützbalken, Gleise, Lore, Kohleflöz, Einsturz), Globus der
Bibliothek, Lavafälle und Lavahalle, Zauberhüte und Umhänge, Stabanhänger.

## Werkzeuge

| Skript | Zweck |
|---|---|
| `fetch_assets.sh` | lädt die Rohpakete |
| `stage1_manifest.py` + `kit.py` | baut `v2/assets/stage1.glb` (Auswahl, Vereinfachung, WebP-Texturen) |
| `creature.py` | vereinfacht animierte Kreaturen |
| `custom.py` | baut die eigenen Modelle |

## Bekannte Lücken

- Die OpenUSD-Kopie enthält keine Animationen. Der Drache hat ein Skelett, aber keine Bewegungen; sie werden im
  Spiel über die Knochen erzeugt oder in Blender nachgebaut.
- Das freie Outfit-Paket enthält Bauer und Waldläufer, kein Magier-Outfit. Hüte, Roben-Teile und Farbvarianten
  für die Kostüme entstehen in Blender.
