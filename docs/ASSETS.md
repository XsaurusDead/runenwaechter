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
| Character Pack Skeletons | Kay Lousberg (KayKit) | github.com/KayKit-Game-Assets | Skelett-Kumpel, Grubengeist und Wächter der Mine (mit Animationen, eingefärbt) |
| Dungeon Remastered, Furniture Bits | Kay Lousberg (KayKit) | github.com/KayKit-Game-Assets | Ergänzende Möbel und Requisiten |
| Ultimate House Interior Pack | Quaternius | github.com/trebeljahr/quaternius-showcase (GLB) | Kamin, Sessel, runder Tisch, Vorhänge und Zimmerpflanzen im Schloss |

Quaternius: https://quaternius.com · KayKit: https://www.kaylousberg.com

## Vom Projektinhaber bereitgestellt

Zwei Pakete im facettierten Low-Poly-Stil, als fertige GLB-Dateien mit Skelett und den Bewegungen Idle, Move und
Attack geliefert und unverändert übernommen:

| Paket | Inhalt | Ort im Spiel |
|---|---|---|
| WizardVR_Mages („Zauberkammer“) | 10 Magier mit je 6 Skins (60 Dateien) | `v2/assets/mages/<Figur>/<Figur>_<Skin>.glb` |
| WizardVRAssets („Bestiarium“) | 3 Bosse und 15 Gegner (18 Dateien) | `v2/assets/creatures/` |

Die Rechte an diesen Dateien liegen beim Projektinhaber. Sie ersetzen die bisherigen Gegner aus den
Quaternius- und KayKit-Paketen (Wolf, Spinne, Wespe, Natter, Ratte, Ork, Skelette, Dämon) und die per Code
erzeugten Magier-Figuren. Magier und Händler sind inzwischen durch die „Runenmagier“ (unten) ersetzt. Das Wild der Ebene 1 (Hirsch, Reh, Fuchs,
Frosch) stammt weiter von Quaternius.

## Musik

**Vom Projektinhaber bereitgestellt** (als MP3 geliefert, für das Spiel auf einheitliche Lautheit gebracht und als
OGG gespeichert). Der Projektinhaber gibt an, dass die Stücke frei verwendbar sind. Titel und Urheber laut den
Angaben in den Dateien:

| Datei | Einsatz | Titel | Urheber |
|---|---|---|---|
| `menu_1`, `menu_2` | Hauptmenü | Spiral of Time · glass house | Guillermo Guareschi · numbthefeelings |
| `hub_1`, `hub_2` | Schloss | Face The Future · Lounge | Aylex · Chill Pulse |
| `stage1_1` bis `_3` | Ebene 1 | Medieval Village · Breton · Ballad | Walen · Pufino · Pufino |
| `stage2_1` bis `_3` | Ebene 2 | Area 16 · Arbiters Trial · Arrival | Project Ex · Pufino · Aylex |
| `boss_1` bis `_3` | Bosse der Ebenen 1 und 2 | Roar · Back To Life · Adrenaline Drive | Zambolino · Aylex · Aylex |
| `endboss_1` bis `_3` | Endboss | Metal Is Trash · Iron Pulse · Machine Head | Pufino · Nebulite · Zambolino |

Hinweis: Mehrere dieser Urheber veröffentlichen über „Free To Use“ (https://freetouse.com/music). Dort ist die
kostenlose Nutzung an eine Namensnennung (Urheber, Titel, Link) gebunden und für nicht-kommerzielle Inhalte gedacht.
Die Nennung steht in dieser Tabelle und im Einstellungsmenü des Spiels (Reiter „Ton“). Vor einer kommerziellen
Veröffentlichung sollten die Lizenzen je Stück geprüft werden.

**Selbst erzeugt:** `stage3` (Höllenschlund, Ebene 5), `frost_1` „Gletschertal“ und `frost_2` „Polarlicht“ (Frostschloss, Ebene 2), `frostboss` „Hrimgar“ (Boss Ebene 2), `wueste_1`, `wueste_2`, `wuestenboss` (versunkene Wüste, Ebene 4), `pause` und `ende` sind per Skript komponiert und gerendert (`tools/music/synth.py`
mit den Klangerzeugern, `tools/music/compose.py` mit den Stücken; keine fremden Aufnahmen). Das Skript kann auch
Stücke für Menü, Schloss, Ebene 1 und 2 und die Bosse erzeugen; sie werden derzeit nicht verwendet.

## Selbst gebaut (Blender)

Fertig (`tools/assets/custom.py` → `v2/assets/custom.glb`): neun Zauberstäbe (Lehrling, Wurzelholz, Elfenbein,
Knochen, Drachenhorn, Gold, Urholz, Sternenholz, Falkenfeder), Trankflasche mit Korken, Armschiene, Zauberrolle,
Laternenpfahl, Schatztruhe (Korpus und Deckel getrennt, damit der Deckel aufklappen kann).

Im Spiel per Code erzeugt (kein Blender): die Magier-Figuren mit Roben, Hüten, Kapuzen, Kronen und Geweih
(`v2/js/wizard.js`), die Stabanhänger, die Architektur des Schlosses mit Kuppel, Empore, Teppichen und Buntglas
sowie der Globus mit seiner Weltkarte (`v2/js/globus.js`). Die Wände und Böden nutzen die Stein-, Putz- und
Holztexturen der Quaternius-Pakete.

**Frostschloss (Ebene 2) – Frost-Paket „Nordlicht“, vom Projektinhaber bereitgestellt** (ersetzt „Raureif“ mit denselben
Namen; eigene Modelle, prozedural erzeugt): `v2/assets/raureif.glb` (volle Fassung, 100 Bausteine) und
`v2/assets/raureif_mobil.glb` (vereinfachte Geometrie, gleiche Namen; lädt auf der Quest und bei Qualität „mittel“ oder
„niedrig“), die acht Kreaturen in `v2/assets/creatures/` und die 17 Angriffseffekte in `v2/assets/spells/` (gleiche Dateinamen
wie unten). Dazu 14 Zusatzmodelle in `v2/assets/nordlicht/` (NZ_Tunnel, NZ_Ruine, NZ_See, NZ_Spalte, NZ_Gipfel, NZ_Hof,
NZ_Eissperre mit Clip „Open“, NZ_Minentor mit Clip „Break“, sowie Frostfassungen von Portalbogen, Gleis, Lore,
Holzstapel, Geröll und Grubenlampe für den Mineneingang). Sie ersetzen im Weltaufbau (`v2/js/world2.js`) die bisher gebauten
Eishöhlen-Tunnel, Ruinenmauern, Seefläche, Spaltwände, den Hofboden, die Eissperre im Torbau, die Bretter am Mineneingang;
die Gipfel stehen neu rund um die Bergkette. Das Polarlicht der Polarnacht ist kein Modell, sondern ein eigener
Shader im Spielcode (`v2/js/mood2.js`; das Nordlicht-Modell des Pakets wird nicht mehr verwendet).

Vorgänger (gleiche Dateien, inzwischen ersetzt): **Frost-Paket „Raureif“, vom Projektinhaber bereitgestellt** (eigene Modelle, prozedural erzeugt;
Generatoren im Paket unter `raureif/Quelle`): `v2/assets/raureif.glb` (100 Bausteine in fünf Gruppen: Frostschloss –
Ringmauer, Mauer- und Spitztürme, Torbau, Bergfried, Prunktreppe, Geländer, Pfeiler, Kandelaber, Thron, Säulen, Banner,
Rosette, Wappen, Statue, Brunnen, Bodenmosaik, Siegel, Portal, Eisbrücke; Eis und Gletscher; Frostwald; Lager und Spuren;
Magie und Schätze), acht Kreaturen mit eigenen Animationen in `v2/assets/creatures/` (FrostWolf, FrostKnight, SnowWraith,
FrostLantern, IceScorpion, FrostGiant, FrostColossus = Boss Hrimgar, PolarFox) und 17 Angriffseffekte im RuneFX-Format in
`v2/assets/spells/` (wolfsbiss, frostgeheul, eisklinge, geisterhauch, frostfunke, eisstachel, riesenstampf, eisbrocken,
kolosshieb, eisdornen, kristallsalve, frostatem, eissturm, zapfenregen, bannkreis, phasensturm, sprungschlag); dazu
`v2/js/raureif.js` (Zuordnung Gegner → Datei, Looks, Effekte). Die Bewegungen der Bausteine (Fahnen, Flammen, Ringe,
Dampf, Wind …) stammen aus den Idle-Clips der Einzelmodelle des Pakets und laufen als Shader (`v2/js/rfmove.js`).
Im Code ergänzt (`v2/js/ice2.js`, `world2.js`): Tunnel der Eishöhle, Mauerreste der Ruine (Stein-Textur des Dorf-Pakets),
die Eissperre im Torbau, gefrorener See, Gletscherspalte, Polarlicht, Sonnenfinsternis-Himmel und Schneefall.

**Zauberstäbe der Stabwerkstatt – vom Projektinhaber bereitgestellt** (eigene Modelle): `v2/assets/staebe/Stab_*.glb`
mit zehn Stäben (Eisbruch, Feuerschwinge, Donnerkeil, Jadekobra, Nachtwache, Mondweber, Kirschklang, Rosenhain, Flutkrone,
Sonnenwerk), je drei Materialien (Grund, Metall, Licht) mit Farben je Ecke; Spitze und Anhängerpunkt im Spielformat.

**Waldpfoten – vom Projektinhaber bereitgestellt** (eigene Modelle, prozedural erzeugt; 16 Tiere, 54 Skelettanimationen):
neue Modelle für Reh, Hirsch, Fuchs und Frosch (`v2/assets/creatures/deer|stag|fox|frog.glb`, ersetzen die alten) und zwölf
Kulissentiere – Grasland: Marienkäfer, Wiesenbläuling, Hofschwalbe, Glühwürmchen; Mine: Grubenmaus, Kupferratte,
Geodenschnecke, Laternenassel; Höllenschlund: Feuerfalter, Glutmolch, Basaltkrabbe, Aschensegler (`v2/assets/creatures/`).
Verhalten im Spiel: `v2/js/fauna.js`.

**Versunkene Wüste (Ebene 4) – Wüsten-Paket „Sonnengrab“, vom Projektinhaber bereitgestellt** (eigene Modelle,
prozedural erzeugt; Generatoren im Paket unter `sonnengrab/Quelle`): `v2/assets/sonnengrab.glb` (100 Bausteine `SG_…` in
fünf Gruppen: Pyramide und Tempel – große begehbare Pyramide mit Portal, Gang, Halle und Schacht, kleine begehbare
Pyramide, Stufenpyramide, Pylon, Obelisk, Sphinx, Kolosse, Säulen, Thron, Sonnenstein, Reliefs, Statuen, Einsturzboden,
rotes Portal, glühender Durchgang, Pfeilwand; Grabkammer; Höhle und Wüste; Oase und Lager; Schatz und Magie), zehn
Kreaturen mit eigenen Animationen in `v2/assets/creatures/` (MummyGuard, SandScorpion, SandCobra, DesertJackal,
TombWraith, TombGuardian, SwarmScarab, SandGolem, ScarabKing = Boss Kheret, Fennec) und 20 Angriffseffekte im
RuneFX-Format in `v2/assets/spells/` (mumienhieb, skorpionstich, kobragift, schakalbiss, grabfluch, chepesch,
golemfaust, golemstampf, kaeferbiss, scherenhieb, eingraben, giftsalve, sandwirbel, kaeferschwarm, sandregen, totenruf,
sandbann, pfeilfalle, reliktstrahl, einsturz); dazu `v2/js/sonnengrab.js` (Zuordnung Gegner → Datei, Looks, Effekte,
Bewegungsdaten). Jeder der 100 Bausteine steht in jeder Zufallskarte mindestens einmal (`v2/js/layout4.js` prüft das).
Die Bewegungen der Bausteine bringt das Kit selbst mit (`extras.mov`) und sie laufen wie bei Raureif als Shader.
Im Code ergänzt (`v2/js/world4.js`): Sandboden und Höhlendecke; Kegel-Tropfsteine, Deckenleuchten, Oasenwasser,
Tor-Block und Zwischenwand sind seit „Sonnenfeuer“ nur noch Ersatz, falls ein Zusatzmodell fehlt. Musik: `wueste_1` „Sandmeer“, `wueste_2` „Grabkammer“,
`wuestenboss` „Der Skarabäuskönig“ (selbst erzeugt, `tools/music/compose.py`).

**Überarbeitung „Sonnenfeuer“ (vom Projektinhaber bereitgestellt)** ersetzt Kit, Figuren und Effekte der Wüste mit denselben
Namen: `v2/assets/sonnengrab.glb` (volle Fassung, 100 Bausteine, neue Stoffe Stein/Sonne/Flamme/Lapis/Licht/Wasser/Glut) und
`v2/assets/sonnengrab_mobil.glb` (vereinfachte Geometrie, gleiche Namen; lädt auf der Quest und bei Qualität „mittel“ oder
„niedrig“), die zehn Kreaturen in `v2/assets/creatures/` und die 20 Angriffseffekte in `v2/assets/spells/`. Dazu 15
Zusatzmodelle in `v2/assets/sonnenfeuer/`: SZ_Sonnentor (Clip „Open“, ersetzt den Tor-Block), SZ_Sonnenzeichen (drei Sonnen
über dem Tor, ersetzt die gezeichneten Scheiben), SZ_Zwischenwand (Gruft), SZ_Oasensee (ersetzt das Oasenwasser),
SZ_Deckenzapfen (ersetzt die Kegel-Tropfsteine), SZ_Wurzelhang (Decke am Höhlenrand), SZ_Sonnenkristall (Sonnengrotte und
Sandsturm), SZ_Sternenhimmel (Sternenflecken der Sternenhöhle), SZ_Glutader (Glutsand) sowie neu SZ_Glutbecken,
SZ_Schlangenfackel, SZ_Lotuslaterne, SZ_Sonnenuhr, SZ_Schreiberpult und SZ_Wuestenrose (Halle, Pyramideneingänge,
Tempel, Sphinx, Grabtunnel, Oase, Karawane, Obelisken, Gruft, Bernsteingrotte und verstreut im Sand). Die frühere
Darstellung im Code springt nur noch ein, wenn ein Zusatzmodell fehlt.

**Endboss (Ebene 5) – Paket „Azgoroth“, vom Projektinhaber bereitgestellt** (eigener Entwurf, prozedural in Python erzeugt; seit
Paket 45 von Grund auf neu gebaut): `v2/assets/creatures/Azgoroth.glb` (Lavadrache, 257.226 Dreiecke, 38 Bewegungen) und
`AzgorothPhoenix.glb` (Phönixdrache mit vier Schwingen, Sonnenkrone und Hakenschnabel, 314.884 Dreiecke, 46 Bewegungen), dazu
`AzgorothQuest.glb` und `AzgorothPhoenixQuest.glb` (44 und 45 Tsd. Dreiecke, zwei Stoffe, gleiche Knochen und Bewegungen; laden auf der
Quest und bei Qualität „mittel“ oder „niedrig“, die Quest-Fassung des Drachen steht auch im Bestiarium). `v2/js/drachenhaut.js` lässt
Lava durch die Adern fließen und Flammen durchs Gefieder laufen, dazu Rauch aus den Schloten und Lichtspuren an den Schwingen. 22 Effekte im RuneFX-Format in `v2/assets/spells/` (drachenhieb, drachensturz, hoellenglut, hoellenatem,
lavaeruption, hoellenmeteor, drachengebruell, atembann, schwanzfeger, fluegelsturm, erdriss, glutspur, wiedergeburt, phoenixaura,
glutfeder, sturzfeuer, feuerkranz, phoenixrad, feuertornado, sonnennova, aschetod, phoenixglut) und `v2/js/azgoroth.js` (Looks und
Effekte; beim Einbau um Klänge, breite Atemkeile und die sparsame Darstellung für die Brille ergänzt). Ersetzt `LavaDragon.glb`.
**Paket „Endboss“, vom Projektinhaber bereitgestellt:** acht neue Bewegungen für beide Formen und sieben Modelle im Bausatz
`bosswerk*.glb` (Obsidianspeer, zwei Panzerschuppen, Feuergeist mit linker und rechter Schwinge, Finstersonne).

**Statusbuch „Herzblatt“ (vom Projektinhaber bereitgestellt):** `v2/assets/Herzblatt.glb` (Buch mit Clips Closed, Open, Opened,
Close) und `v2/js/herzblatt.js` (Anbindung; ergänzt um Umschalten und die Bücher der Mitspieler). Seit dem Paket
„Weltenkarte und Runenkodex“ nur noch Ersatz, falls der Bausatz `sternenwerk*.glb` fehlt.

Minen-Bausatz (`tools/assets/mine_kit.py` → `v2/assets/stage2.glb`): Gleis, Drehplatte, Lore mit Ladung,
Kohlehaufen, Geröll, Felsbrocken, Grubenlampen, Kristalle, Portalbogen, dazu abgerissenes Gleis, Druckplatte,
Dampfrohr, Tropfsteine, Leuchtpilze, Schubkarre, Werkzeug, Leiter, Seilrolle, Knochen, Holzstapel, Kette, Erzader
und Balkenschutt. Türstöcke, Verzug, Wegweiser und Spinnweben
der Mine entstehen im Spiel (`v2/js/world3.js`) mit den Holztexturen des Dorf-Pakets.

Lavahalle (`v2/js/world5.js`): Fels, Lavasee, Lavafälle, Tropfsteine und Basaltsäulen entstehen im Code und im
Shader; ein eigenes Kit gibt es nicht.

## Werkzeuge

| Skript | Zweck |
|---|---|
| `fetch_assets.sh` | lädt die Rohpakete |
| `stage1_manifest.py` + `kit.py` | baut `v2/assets/stage1.glb` (Auswahl, Vereinfachung, WebP-Texturen bis 1024, Normal-Maps für Mauerwerk, Holz, Rinde, Fels; dazu Fernstufen `<Name>_fern` der Bäume und Gräser) |
| `creature.py` | vereinfacht animierte Kreaturen |
| `custom.py` | baut die eigenen Modelle |
| `hub_manifest.py` + `kit.py` | baute `v2/assets/hub.glb` (Möbel des ersten Schlosses). Davon sind mit `glb_teilen.mjs` nur noch die sieben Kleinteile übrig, die die Ebenen benutzen |
| `mine_kit.py` | baut den Minen-Bausatz der Ebene 2 |
| `kit_schonend.mjs` | verkleinert einzelne Bausteine eines GLB schonend und speichert sie als eigenes Kit ohne Bilder |
| `kit_teilen.py` | teilt die `mondschloss`-Kits in den Teil fürs Schloss und den für die Häuser der Ebene 1 |
| `fernstufen.mjs` | berechnet die Fernstufen des Schlosses nach festen Regeln (Vorstufe; ausgeliefert ist die Auswahl von `bildstufen.mjs`) |
| `stufen.mjs` | berechnet die Fernstufen der Ebenen-Pakete (Morgenhain): zwei kürzere Dreieckslisten je Baustein ohne eigene Fernfassung |
| `weitstufe.mjs` | ergänzt die `_fern.bin` um die dritte Stufe für die weite Ferne (nach `stufen.mjs` ausführen) |
| `weitdeckel.mjs` | begrenzt die dritte Stufe von Kleinteilen auf das, was ihre Bildgröße hergibt (nach `weitstufe.mjs`; danach `rueckseiten.mjs`). `mondschloss_mobil` hat seine dritte Stufe nur daraus: Schloss-Möbel stehen auch in den Häusern der Ebene 1 |
| `horizont.mjs` | rechnet aus Weitstufe und Rückseiten die vierte Stufe „Horizont“ (`<kit>_horizont.bin`, ab 60 m, nur Quest, Ebene 1; ab 80 m Ebene 2: `reifkrone_mobil`, `reifkrone_mobil_plus` mit `0.42 0.18` und `arena/a2` mit `0.34 0.2`; ab 64 bis 90 m Ebene 5: `glutthron_mobil`, `glutthron_mobil_plus` mit `0.42 0.18` und `arena/a5` mit `0.35 0.2`). Verwirft Fassungen, die das Farbbild zu Streifen ziehen (`verschmiert.mjs`); mit `BILD=auswahl.bin` tritt eine bildgeprüfte Auswahl aus `bildstufen.mjs` (`EIGEN=1`, `LAMBDA 14`) je Teil mit an, so sind die Listen der Ebenen 2 und 5 entstanden. Nach jeder Änderung an Kit, `_fern.bin` oder `_rueck.bin` als Letztes neu ausführen |
| `fern2horizont.mjs` | dasselbe bildgeprüft, für Bausätze ohne `_rueck.bin` (Dorf und Wiesenwerk): `bildstufen.mjs rechne … 60,90`, wählen, dann die erste Stufe als `<kit>_horizont.bin` schreiben |
| `bildstufen.mjs` | wählt die Fernstufen nach dem Bild: rechnet je Teil viele Fassungen, vergleicht sie aus zwölf Richtungen in der Bildgröße der jeweiligen Entfernung mit dem vollen Modell und nimmt die sparsamste ohne sichtbare Lücken. Die Listen des Schlosses und aller Ebenen-Kits der Quest stammen daraus; `MEHR=a.bin,b.bin` lässt weitere Listen mit antreten (etwa aus `tools/arena/stufen.mjs` mit eigenen `STUFEN`); danach `rueckseiten.mjs` |
| `figurfern.mjs` | hängt an die GLB-Dateien der Magier und des Händlers kürzere Dreieckslisten für die Ferne (`primitive.extras.fern`), nach jeder Änderung an einer Figur neu ausführen: `node figurfern.mjs .011 …_mobil.glb` (Quest), `node figurfern.mjs .005,.011 ….glb` (PC) |
| `pflanzenstufen.mjs` | schreibt die Fernlisten nur für die genannten Pflanzen eines Kits neu und lässt alle übrigen stehen: `node pflanzenstufen.mjs <kit>_fern.bin <kit>.glb .35 <Namen>` (PC), `.08` statt `.35` für die Quest; danach `rueckseiten.mjs` |
| `einzelstufen.mjs` | schreibt die Fernlisten nur für die genannten Bausteine eines Kits neu, mit fester Zielzahl an Dreiecken: `node einzelstufen.mjs <kit>_fern.bin <kit>.glb Name=Stufe1 …` (mit eigener `_fern`-Fassung) oder `Name=Stufe1,Stufe2,Weit`; danach `rueckseiten.mjs` |
| `obenwahl.mjs`, `waehl5.mjs`, `horizrueck.mjs` | wie `bildstufen.mjs`, aber mit Blicken von oben und von der Seite, seit man bis 18 m hoch fliegt (Ebene 4, Paket 90 des Artists): `obenwahl` rechnet die Listen, `waehl5` wählt sie nach Bildfehler und Kosten, `horizrueck` passt eine Horizontliste an die Rückseitendatei an. Ebene 4 hat damit eine weitere Stufe ab 180 m (`duenenglanz_mobil*_horizont.bin`, `stage4_neu_mobil_horizont.bin`) |
| `rueckseiten.mjs` | sucht für ein Kit alle Dreiecke, deren Rückseite ein Spieler im Spiel sehen kann (`<kit>_rueck.bin`). `v2/js/rueckseiten.js` legt dafür beim Laden Gegenstücke an, sonst sähe man durch Kessel, Dächer und Säulenringe hindurch. Nach jeder Änderung an einem Kit und seiner `_fern.bin` neu ausführen, sonst gelten die alten Listen nicht mehr und das Kit bleibt einseitig. Für die Ebenen mit `AB_GROSS=`/`AB_KLEIN=` (Umschaltweiten der Ebene), `FLUG=16` und `OHNE=Gipfel` aufrufen; danach die Horizontliste mit `horizmerk.mjs` nachziehen |
| `horizmerk.mjs` | schreibt eine Horizontliste auf eine neu gerechnete `_rueck.bin` um, ohne sie neu zu rechnen: `node horizmerk.mjs <kit>_horizont.bin <alte _rueck.bin> <neue _rueck.bin> <ziel>` |
| `baenderflick.mjs` | rückt Bänder und Seile, die neben ihrem Pfosten hängen, an den Pfosten (alte Türstöcke der Mine) |
| `figurstufe.mjs` | kürzere Dreieckslisten für Figuren mit Skelett, mehrere Figuren in einer Datei. `KLEIN=0.008` hält Körperteile ab dieser Größe (Augen, Ohren, Federn, Stacheln), `ALT=<bisherige Liste>` rechnet nur die genannten Figuren neu |
| `figurweit.mjs` | Weitstufe der Figuren für die Brille (`figuren_mobil_weit.bin`, ab 55 m, rund 500 Dreiecke): fasst mit meshoptimizer ab 1.0 („Permissive“) auch über Bildkanten zusammen und räumt danach Dreiecke auf, die quer über die Bildtafel lägen. `MESHOPT=<Paket> node tools/assets/figurweit.mjs morgenhain 480 0.05` (ebenso `reifkrone`, `duenenglanz`; `glutthron 480 0.05 CinderImp EmberCobra EmberKnight HellHound SolarWatcher MagmaBrute`; `lebenswelt 300 0.05 schaf mammut kamel robbe pinguin`), nach jeder Änderung an den Figuren neu |
| `figurflick.sh` | findet in den leichten Figuren Texturpunkte, die nach dem Vereinfachen eine falsche Körperstelle zeigen, und malt sie richtig nach (`uvflick.mjs`, `uvflick.py`, `uvort.mjs`, `glbecken.mjs`) |
| `tools/music/compose.py` | komponiert und rendert die Musik |

## Bekannte Lücken

- Die OpenUSD-Kopie enthält keine Animationen. Der Drache hat ein Skelett, aber keine Bewegungen; sie werden im
  Spiel über die Knochen erzeugt oder in Blender nachgebaut.
- Die freien Figurenpakete enthalten kein einheitliches Magier-Set mit Animationen (geprüft: Quaternius RPG
  Characters, Modular Men/Women, KayKit Adventurers). Die Magier sind deshalb schlichte, selbst erzeugte Figuren.

## RuneFX-Zauberpaket

`v2/assets/spells/` (50 GLB-Modelle mit 126 Animationsclips, je eine JSON-Beschreibung, `manifest.json`) sowie
`v2/js/rune-player.js` und `v2/js/rune-bridge.js`: vom Projektinhaber bereitgestellt. Die 50 Zauber der Spieler zeichnet
inzwischen das „Zauberwerk“ (unten); die alten Modelle bleiben als Ersatz liegen und werden sonst nicht mehr geladen.

## Windhain und Erzlicht

`v2/assets/windhain.glb`, `v2/js/windhain.js`, `v2/assets/erzlicht.glb` und `v2/assets/erzlicht/EL_*.glb`
(Modellpakete für Ebene 1 und 2 samt Einbau-Patches): vom Projektinhaber bereitgestellt.

## Sternhof

`v2/assets/sternhof.glb` (Modellpaket für das Magierschloss samt Einbau-Patch): vom Projektinhaber bereitgestellt.

`v2/assets/weltkarte.jpg` (Weltkarte des Globus): die Karte aus diesem Paket (Material `SH_Weltkarte`), im Projekt
ergänzt um ein Wappen mit Schneeflocke auf dem Eis-Kontinent (Ebene 2) und einen größeren Wüsten-Kontinent im Südosten
(Küste, Dünen, Pyramiden, Oase, Höhleneingänge, Wappen mit Pyramide; Ebene 4). Erzeugt mit `tools/globus/weltkarte.py`
aus `sternhof.glb`; das Skript gibt auch Breite und Länge der Wappen für die Marker aus. Das Kit selbst lädt das Spiel seit dem neuen
Schloss nicht mehr (die Weltkugel entsteht in `globus.js`); es bleibt als Quelle der Karte im Projekt.

## Glutkrone

`v2/assets/glutkrone.glb` (Modellpaket für Ebene 3 samt Einbau-Patch): vom Projektinhaber bereitgestellt.

## Sternensiegel

`sternensiegel/` (Oberflächen-Paket mit Titelmotiv `Nacht.webp`, Zeichen und Zeichencode samt Einbau-Patch für V1 und V2):
vom Projektinhaber bereitgestellt.

## Schloss-Bausätze (`v2/assets/schloss/`)

Eigene Modelle für das Magierschloss, mit Blender-Skripten in `tools/schloss/` erzeugt (`stoffe.py` Stoffe, `bau.py` Räume, `halle.py` Bibliothek,
`moebel.py` Einrichtung, `sammlung.py` Museum und Schlafzimmer, `winter.py` Festschmuck, `uebung.py` Übungssaal, `karte.py` Ständer und Wandrahmen der Schlosskarte, `packe.sh` packt und legt sie ab): `hb` (Halle), `sb` (Räume und Türen),
`sm` (Möbel), `sd` (Drachenskelett, Fundstücke, Rundbank, Lampen, Mobiles, Stofftiere, Ritterrüstung, Besen, Staubwedel, Kassenbuch, Strickzeug), `wi` (Festschmuck, nur in der Festzeit geladen), `ue` (Strohpuppe, Schiefertafel, Bannkreis, Banner der sechs Elemente, Stabkübel), `ka` (Schlosskarte: Ständer, Rahmen, Kompassnadel), je als PC- und `_mobil`-Fassung mit
Fernstufen (`_fern.bin`; auch die Türflügel nutzen sie, siehe `mitStufen` in `schlosstueren.js`). `buehne_1` bis `buehne_5` sind Rundbilder der Ebenen für das Museum, aus dem Spiel selbst aufgenommen.

`assets/schloss/fs*.glb` (Bausteine `FS_…`, `tools/schlossfund/`, `v2/js/schlossfund.js`): acht bewegte Fundstücke des Schlosses (Harfe, Standuhr, Grammophon, Teeservice, Aquarium, Alraunen, Schaukelstuhl, Blumenampel),
eigene Modelle, vom Projektinhaber bereitgestellt. Sie treten an die Stelle der gleichnamigen `MO_…` aus `assets/lebenswelt/w0`; fehlt der Bausatz, bleiben die alten stehen. Dazu `zp*.glb` (Bausteine `ZP_…`,
`zimmer.py`, ebenfalls vom Projektinhaber bereitgestellt): Rosenbäumchen, Leuchtfarn und Monstera für `MO_Pflanze_8`, `_6` und `_7`.

Bewegungen der 38 Gegner, Minibosse und Bosse (Ebenen 1 bis 5, ohne Drache), der 37 Tiere, der 10 Magier samt 50 Prunk-Skins und von Mirko: Clips neu gerechnet mit `tools/figuren/` (immer von der alten Datei aus, nicht von einer schon erneuerten), vom Projektinhaber
bereitgestellt. Clipnamen, Schlagzeiten und Knochen sind geblieben. Darüber liegt zur Laufzeit `v2/js/schwung.js` (Nachschwingen, Blick zum Spieler, Kurvenlage, Treffer). Die Magier haben zusätzlich den Clip `Ruhe` (Stand ohne Gesten) für Mitspieler und Spiegelbild (`echt` in `mages.js`).

Feine Formen (gedrechselte Profile, geheftete Polster, Stoff mit Falten, Flechtwerk, Nieten) stehen in `fein.py`. Dieselben Baupläne ergeben zwei Netze: ohne Angabe die Fassung für
den PC, mit `MOBIL=1` die für die Brille (weniger Ecken, eigene Bildlage und eigene Bilder, eigene Fernliste `<kit>_mobil_fern.bin`). `packe.sh` nimmt beide Ordner entgegen (`ZIEL`, `ZIEL_MOBIL`).
Nach `hb` und `sb` gehört `tools/schloss/tuerkern.py` (Kern der Türblätter, damit kein Himmel zwischen den Brettern steht) und auf `hb_fern.bin` `tools/assets/buecherfern.mjs` (jedes Buch
behält fern seinen Rücken; Aufruf im Kopf der Datei). Hinter den Wandfeldern der Halle steht im Spiel eine dunkle Rückwand (`rueckwand` in `schloss.js`).
Bricht ein Lauf ab, übernimmt `WEITER=1` die fertigen Bilder, wenn Netz und Bildlage noch genau gleich sind. `tools/schloss/uvsplitter.mjs` findet Dreiecke, deren Ecken in der
Bildlage weit auseinanderliegen (sie zögen einen Streifen quer durch das Bild); nach jedem Backen muss die Liste für das gebaute Kit leer sein.

`tp` sind die Teppiche: elf gewebte Muster mit Kordel, Fransen und Quasten, je Raum ein eigenes Wappen. Gezeichnet in `tools/schloss/teppich/muster.js`
(`zeichne.cjs` legt die Bilder ab), gewebt und zu Netzen gemacht von `weben.py`, gepackt mit `tools/assets/glb_pack.mjs`. PC und Quest haben verschiedene Netze,
deshalb zwei Fernlisten (`tp_fern.bin`, `tp_mobil_fern.bin`, beide aus `bildstufen.mjs`). `TP_Teppich_Zimmer_T` ist das Feld, das die Farbe des Zimmers annimmt.

Möbel und Tiere
aus „Mondschloss“ und „Lebenswelt“ (vom Projektinhaber bereitgestellt) stehen weiter in den Räumen, die Zauberbilder hängen in anderer Verteilung.

## Mondschloss

Einrichtung des Magierschlosses, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 98 Modelle in einem gemalten
Stil, davon 54 mit eingebauter Bewegung (`rfmove.js`). Sie ersetzen die Möbel und Bauteile des alten Schloss-Bausatzes: Regale, Tische,
Bett, Kamine, Leuchter, Treppen, Kuppel, Fenster, Banner, Teppiche, Pflanzen, Fernrohr, Globusgestell mit Luftschiffen, Händler. Die
Weltkarte auf dem Globus, Bosse, Magier, Zauberstäbe, Trophäen, Gemälde und Wandtexturen gehören nicht dazu und bleiben.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `mondschloss.glb`, `mondschloss_mobil.glb` | PC- und Quest-Fassung: die 56 Bausteine, die in den Räumen des Schlosses stehen |
| `mondschloss_haus.glb`, `mondschloss_haus_mobil.glb` | 17 Bausteine, die nur in Häusern und Türmen des Graslands stehen, ohne eigene Bilder; lädt mit Ebene 1 |
| `mondschloss/Kassetten.webp`, `Kassetten_mobil.webp` | vier Bilder der bemalten Decke unter der Empore des früheren Schlosses (derzeit nicht verwendet) |
| `mondschloss*_fern.bin`, `mondschloss*_rueck.bin` | Fernstufen (kürzere Dreieckslisten je Teil) und Rückseiten je Kit |

Geteilt mit `tools/assets/kit_teilen.py` (dort stehen auch die 25 Bausteine des früheren Schlosses, die niemand mehr braucht). Die
vollständigen Kits (97 Bausteine) und ihre Fernstufen liegen in der Git-Geschichte (Stand `8d13314`); nach einer Änderung dort neu teilen.

## Feuer (alle Ebenen und das Schloss)

`v2/assets/feuer/flammen.jpg` (PC und Quest, auf der Quest bewusst ungepackt, weil jeder Farbkanal ein eigenes Feuer trägt; `flammen_mobil.jpg` ist die alte halbe Fassung und wird nicht mehr geladen) sind Bildfolgen aus einer eigenen Strömungssimulation: Fackel, Lagerfeuer und
Feuerwand, je 64 Bilder als nahtlose Schleife, eine Sorte je Farbkanal. `v2/js/feuer.js` ersetzt nach dem Laden der Kits alle
Flammen aus festen Kegeln (Material `*_Flamme`) durch diese Feuer, an derselben Stelle und in derselben Größe. Fehlt eine Datei, bleiben die alten
Flammen. Erstellt für dieses Spiel; Simulation und Packer liegen im Paket (`23-feuer/Quelle`).

## Morgenhain (Ebene 1)

Alle Modelle des Offenen Graslands in High Poly, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 193 Modelle:
Bäume, Gräser, Blumen, Häuser, Ruinen, Felsen, Fallen, Truhe und Beute, zehn Tiere, fünf Gegner und der Waldriese. Sie ersetzen in Ebene 1
die Bausteine aus `stage1.glb` und `windhain.glb` und die Kreaturen aus `v2/assets/creatures/`.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `morgenhain.glb`, `morgenhain_mobil.glb` | feste Bausteine, PC- und leichte Fassung (22 und 9 MB); Bäume und Büsche bringen `<Name>_mittel` und `<Name>_fern` mit |
| `morgenhain_fern.bin`, `morgenhain_mobil_fern.bin` | Fernstufen auf denselben Ecken, siehe unten |
| `morgenhain_mobil_plus.glb`, `morgenhain_mobil_plus_fern.bin` | Bausteine der leichten Fassung in besserer Qualität, neu aus der PC-Fassung (`kit_schonend.mjs`): Schädel, Töpfe, Trittplatte, Marktstände, Falter |
| `morgenhain/<Kreatur>.glb`, `morgenhain/<Kreatur>_mobil.glb` | Gegner, Tiere und Waldriese mit Skelett (Idle, Move, Attack, Hit, Death; der Waldriese dazu Sprung, Wurf, Schrei) |
| `morgenhain/figuren_fern.bin`, `morgenhain/figuren_mobil_fern.bin` | Fernstufe dieser Figuren (eine kürzere Dreiecksliste je Netz) |
| `morgenhain/MH_Boden.jpg`, `morgenhain/MH_Boden_Relief.jpg` | Bodenstruktur der Wiese, das Relief nur am PC |

Eingesetzt wird das Paket von `v2/js/morgenhain.js` und `v2/js/hd.js`, nur während Ebene 1 läuft (siehe `docs/DESIGN.md`, „Technik:
High-Poly-Pakete je Ebene“). Fehlt das Kit, eine Fernstufe oder eine einzelne Kreatur, spielt die Ebene mit den bisherigen Modellen
weiter. Die alten Bausätze `stage1.glb` und `windhain.glb` (zusammen 7,7 MB) bleiben dafür im Projekt, werden aber nur noch geladen,
wenn das hochaufgelöste Kit einer Ebene ausfällt (`loadLevel` in `main.js`, `load` in `level1.js`).

Gegner, Tiere und Minibosse aller fünf Ebenen haben ausgearbeitete Gesichter: Augäpfel mit Iris und Pupille in Höhlen mit Lidern, Brauen, Nase,
Mund und Zähne aus einem gemeinsamen Baukasten (Quelle beim Projektinhaber). Kopf und Gesicht bekommen beim Vereinfachen einen festen Anteil der
Dreiecke, damit sie auch in der leichten Fassung lesbar bleiben.

Nach jeder Änderung an einem Kit die Fernstufen neu rechnen (`MESHOPT` wie bei `glb_pack.mjs`); passen Ecken- und Dreieckszahl nicht mehr,
übergeht das Spiel den Eintrag. Die Listen aller fünf Ebenen sind ausgewählt: Jeder Baustein wurde in sechs Einstellungen gerechnet, abgebildet und
mit der nahen Fassung verglichen, je Stufe liegt die beste in der Datei. Wer nur einzelne Bausteine ändert, rechnet mit diesen Gewichten neu; ohne sie
verlaufen Ziegel und Muster, und dünne Flächen verschwinden. Dieselben Umgebungswerte gelten für `zwischenstufe.mjs` und `weitstufe.mjs` und für alle Ebenen.

```bash
export GU=0.3 GF=0.1 SCHUTZ=0.08,0.14 OHNEKLUMPEN=1   # Texturlage und Eckfarben zählen mit; Flächen ab 8 bzw. 14 cm Kantenlänge bleiben stehen
node tools/assets/stufen.mjs v2/assets/morgenhain_mobil_fern.bin v2/assets/morgenhain_mobil.glb
export SCHUTZ=0.14
node tools/assets/weitstufe.mjs v2/assets/morgenhain_mobil_fern.bin v2/assets/morgenhain_mobil.glb
node tools/assets/weitstufe.mjs v2/assets/morgenhain_mobil_plus_fern.bin v2/assets/morgenhain_mobil_plus.glb
SCHUTZ=0.08,0.14 node tools/assets/stufen.mjs v2/assets/morgenhain_fern.bin v2/assets/morgenhain.glb
node tools/assets/weitstufe.mjs v2/assets/morgenhain_fern.bin v2/assets/morgenhain.glb 0.3 0.12
cd v2/assets/morgenhain
node ../../../tools/assets/figurstufe.mjs figuren_mobil_fern.bin 0.28 0.05 *_mobil.glb
node ../../../tools/assets/figurstufe.mjs figuren_fern.bin 0.18 0.02 $(ls *.glb | grep -v _mobil)
```

**Dorf (Paket 47, vom Projektinhaber bereitgestellt):** `dorf.glb`, `dorf_mobil.glb` (Bausteine `NH_…`) mit `_fern.bin`: fünf Häuser, zwei Wachtürme und
die Turmruine der Ebene 1 als Baukasten, für PC und Brille getrennt gebacken. Bauplan je Haus in `v2/js/dorf.js`, Quellen in `tools/dorf/`. Fehlt das Kit,
stehen dort weiter die Häuser aus dem Morgenhain. Dachfelder, Eckquader und Turmkränze haben für die Ferne eigene flache Platten mit
abgezeichnetem Bild (`tools/dorf/platten.py`), damit die Ziegel auch weit weg scharf bleiben.

**Wiesenwerk (Paket 48, vom Projektinhaber bereitgestellt):** `wiesenwerk.glb`, `wiesenwerk_mobil.glb` (Bausteine `WS_…`) mit `_fern.bin`: Windmühle,
Pilzhaus, Heißluftballon, Blumenwagen, Bienenkörbe, Vogelscheuche, Vogelhaus, Picknick, Kaninchenbau, Feenpilze, Sonnenblumen, Heuhaufen und Heuballen
der Ebene 1, für PC und Brille getrennt gebacken. Bauplan je Objekt in `v2/js/wiesenwerk.js`, Quellen in `tools/wiesenwerk/`. Fehlt das Kit, bleiben die
Objekte aus `lebenswelt/w1` stehen. `tools/assets/verschmiert.mjs` sucht Fernstufen, auf denen das Farbbild verschmiert.

**Laubwerk (Paket 49, vom Projektinhaber bereitgestellt):** `laubwerk.glb`, `laubwerk_mobil.glb` (Bausteine `LW_<Name>`, `_mittel`, `_fern`) mit
`_fern.bin` (nur Weitstufe) und `_mobil_horizont.bin`: neue Kronen für alle Laubbäume, Nadelbäume, Büsche und Apfelbäume der Ebene 1. Ein geschlossenes,
weiches Blätterdach mit gemaltem Laub, davor Zweige als echte Form (kein Alpha-Test), Tannen aus Quirlen dachförmiger Nadelzweige um einen dunklen Kern.
`v2/js/laubwerk.js` tauscht nur das Laub in `MH_<Name>`; Stämme, Äste, Blüten und Äpfel bleiben aus dem Morgenhain-Kit. Fehlt das Kit, bleibt alles beim
Alten. Der Stoff heißt `LW_Leaves_Krone`: Wind, Frost und Beidseitigkeit greifen über den Namen. Quellen in `tools/laubwerk/`.

**Blumenwerk (Paket 51, vom Projektinhaber bereitgestellt):** `blumenwerk.glb`, `blumenwerk_mobil.glb` (Bausteine `BL_<Name>`, `_mittel`, `_fern`) mit
Margerite, Mohn, Lein, Zierlauch, Königskerze, Bodenblüher, Klee, Farnen, Blattpflanzen, Pusteblumen und Lavendel. Blütenblätter und Blätter sind gebogene
Formen, die Zeichnung ist hell gemalt, die Farbe steckt in den Ecken. `v2/js/blumenwerk.js` setzt sie an die Stelle von `MH_<Name>`; Hummeln, Falter und
fliegende Schirmchen der alten Bausteine bleiben. Fehlt das Kit, bleibt alles beim Alten. Der Stoff `BL_Grass_Blumen` bekommt Wind, Frost und
Beidseitigkeit über den Namen. Quellen in `tools/blumenwerk/`. Nahes Gras auf dem PC hat zwei gröbere Stufen (ab 9 m und 19 m, `grobHalm` in
`morgenhain.js`, Dreiecke aus `morgenhain_fern.bin`).

**Wüstenwerk (Paket 52, vom Projektinhaber bereitgestellt):** `wuestenwerk.glb`, `wuestenwerk_mobil.glb` (Bausteine `WK_<Name>`) mit `_fern.bin`: die elf
Fundstücke der Ebene 4 (Saguaro, Kugelkakteen, Feigenkaktus, Drachenbaum, Blütenteppich, Steppenroller, Wüstenschiff, Riesenhand, Windspiel, Teeplatz,
Töpferei), für PC und Brille getrennt gebacken. Bauplan je Objekt in `v2/js/wuestenwerk.js`, Quellen in `tools/wuestenwerk/`. Fehlt das Kit, bleiben die
Objekte aus `lebenswelt/w4` stehen. Sandhügel am Fuß nehmen die Bodenfarbe der Stimmung an: `sandton.py` legt ihre Ecken eine Bildhöhe nach oben, der Stoff
erkennt sie daran. Auf der Brille haben die Kits der Ebene 4 eine zusätzliche Stufe ab 12 m (`duenenglanz_mobil_vor.bin`, `duenenglanz_mobil_plus_vor.bin`).

**Grubenwerk (Paket 53, vom Projektinhaber bereitgestellt):** `grubenwerk.glb`, `grubenwerk_mobil.glb` (Bausteine `GW_<Name>`) mit `_fern.bin`: die zehn
Fundstücke der Ebene 3 (Kanarienkäfig, Riesenkristalle, Pilzgarten, Wasserrad, Schmelzofen, Fossilienwand, Grubenlok, Sinterbecken, Edelsteinbaum,
Koboldtür), für PC und Brille getrennt gebacken. Bauplan je Objekt in `v2/js/grubenwerk.js`, Quellen in `tools/grubenwerk/`. Fehlt das Kit, bleiben die
Objekte aus `lebenswelt/w3` stehen. `tools/schloss/glutrand.py` säubert beim Packen das Leuchtbild: Nur Flächen leuchtender Stoffe bleiben hell, sonst
bekämen schmale Kanten im verkleinerten Bild das Licht ihrer Nachbarn im Bildblatt.

**Firnwerk (Paket 54, vom Projektinhaber bereitgestellt):** `firnwerk.glb`, `firnwerk_mobil.glb` (Bausteine `FN_<Name>`) mit `_fern.bin`: die acht
Fundstücke der Ebene 2 (Iglu, Schneemann, Schneeburg, Eisschwan, Totempfahl, Schneeglöckchen, Nordlichtbaum, Schmucktanne), für PC und Brille getrennt
gebacken. Bauplan je Objekt in `v2/js/firnwerk.js`, Quellen in `tools/firnwerk/`. Fehlt das Kit, bleiben die Objekte aus `lebenswelt/w2` stehen.

**Glutwerk (Paket 55, vom Projektinhaber bereitgestellt):** `glutwerk.glb`, `glutwerk_mobil.glb` (Bausteine `HG_<Name>`) mit `_fern.bin`: die elf
Fundstücke der Ebene 5 (Drachenbrunnen, Glut-Stundenglas, Obsidianrosen, Glutglöckchen, Lavakaktus, Drachennest, Dornenranke, Knochenbaum, Höllenglocke,
Seelenorgel, Basaltinsel), für PC und Brille getrennt gebacken. Bauplan je Objekt in `v2/js/glutwerk.js`, Quellen in `tools/glutwerk/`. Fehlt das Kit,
bleiben die Objekte aus `lebenswelt/w5` stehen.

## Reifkrone (Ebene 2)

Die Modelle des Frostschlosses in High Poly, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 132 Modelle:
Schloss und Türme, Frostwald, Eis und Kristalle, Gletscherspalte, Höhle, Lager, Ruine, Mineneingang, Siegel, Beute, Polarfuchs, sechs Gegner und
der Koloss Hrimgar. `raureif` und `nordlicht/` lädt die Ebene nur noch, wenn das Kit fehlt.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `reifkrone.glb`, `reifkrone_mobil.glb` | feste Bausteine, PC- und leichte Fassung (15 und 7 MB) |
| `reifkrone_fern.bin`, `reifkrone_mobil_fern.bin` | Fernstufen auf denselben Ecken |
| `reifkrone/<Kreatur>.glb`, `reifkrone/<Kreatur>_mobil.glb` | acht Figuren mit Skelett |
| `reifkrone/Minentor*.glb`, `Eissperre*.glb`, `Grubenlampe*.glb` | Teile mit eigenem Clip oder Licht |
| `reifkrone/figuren_fern.bin`, `reifkrone/figuren_mobil_fern.bin` | Fernstufe der Figuren |
| `reifkrone/RK_Boden*.jpg` | Schneeboden, Relief nur am PC |

## Erzherz (Ebene 3)

Die Modelle der Kohlemine in High Poly, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 116 Modelle: Fels, Kohle
und Kristalle, Holzausbau, Gleise, Maschinen, Brücken, Lampen, Fallen, Truhe und Beute, vier Tiere, fünf Gegner und der Grubenwächter Morl.
`stage2.glb` und `erzlicht.glb` lädt die Ebene nur noch, wenn das Kit fehlt.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `erzherz.glb`, `erzherz_mobil.glb` | feste Bausteine, PC- und leichte Fassung (7 und 3 MB) |
| `erzherz_fern.bin`, `erzherz_mobil_fern.bin` | Fernstufen auf denselben Ecken |
| `erzherz/<Kreatur>.glb`, `erzherz/<Kreatur>_mobil.glb` | Gegner und Tiere mit Skelett |
| `erzherz/figuren_fern.bin`, `erzherz/figuren_mobil_fern.bin` | Fernstufe dieser Figuren |
| `erzherz/EH_Boden*.jpg`, `erzherz/EH_Fels*.jpg` | Boden und Fels mit Relief |

Im Spiel: Gegner und Tiere lesen das Lampenlicht der Grube mit. Dafür trägt `level3.js` bei den Figuren `creatures[key].stoff` ein, und
`spawnCreature` in `assets.js` ruft das für jedes neue Material auf.

## Dünenglanz (Ebene 4)

Alle Modelle der Versunkenen Wüste in High Poly, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 134 Modelle:
Pyramiden mit Gruft und Thronhalle, Tempel, Standbilder, Grabbeigaben, Leuchten, Fallen, Truhe und Beute, Oasenufer, Höhlenschmuck, Tiere,
Gegner und Kheret, der Skarabäuskönig, dazu 20 Angriffseffekte. Sie ersetzen in Ebene 4 die Bausteine aus `sonnengrab` und `sonnenfeuer`;
diese Dateien und `glutkrone.glb` lädt die Ebene nur noch, wenn das Kit fehlt.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `duenenglanz.glb`, `duenenglanz_mobil.glb` | feste Bausteine, PC- und leichte Fassung (20 und 7 MB) |
| `duenenglanz_fern.bin`, `duenenglanz_mobil_fern.bin` | Fernstufen auf denselben Ecken |
| `duenenglanz/<Kreatur>.glb`, `duenenglanz/<Kreatur>_mobil.glb` | zehn Kreaturen mit Skelett |
| `duenenglanz/figuren_fern.bin`, `duenenglanz/figuren_mobil_fern.bin` | Fernstufe dieser Figuren |
| `spells/…` | Angriffseffekte der Gegner und des Königs (gleiche Namen wie bisher) |

Im Spiel: `duenenglanz.js` meldet das Paket über `hd.js` an, die Entfernungen stehen dort in `GRENZEN`. Die Wasserfläche der Oase kommt aus
`wasser.js`, Ufersteine, Kies und Schilf setzt `world4.js` einzeln an die Wasserlinie.

## Glutthron (Ebene 5)

Alle Modelle des Höllenschlunds in High Poly, vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. 80 Modelle:
Drachenthron, Tore, Säulengänge, Dämme, Schmiede, Lavafälle, Truhe und Beute, vier Tiere und fünf Gegner. Azgoroth und der Phönix sind
eigene Dateien. `glutkrone.glb` lädt die Ebene nur noch, wenn das Kit fehlt.

| Datei in `v2/assets/` | Inhalt |
|---|---|
| `glutthron.glb`, `glutthron_mobil.glb` | feste Bausteine, PC- und leichte Fassung |
| `glutthron_fern.bin`, `glutthron_mobil_fern.bin` | Fernstufen auf denselben Ecken |
| `glutthron/<Kreatur>.glb`, `glutthron/<Kreatur>_mobil.glb` | Gegner und Tiere mit Skelett |
| `glutthron/figuren_fern.bin`, `glutthron/figuren_mobil_fern.bin` | Fernstufe dieser Figuren |
| `glutthron/GT_*.jpg` | Boden, Relief und Lavafeld |
| `spells/gt_…` | sechs Angriffseffekte der Gegner |

Im Spiel: `glutthron.js` baut Halle, Lava, Licht und Funken; Fackeln, Becken, Lavafälle und Portale stehen in einer Lichtkarte, die alle
Bausteine lesen. `glutgegner.js` meldet Gegner und Effekte an.

## Bosskampf (Ebenen 1 bis 4)

**Paket „Bosskampf“, vom Projektinhaber bereitgestellt** (eigener Entwurf, prozedural in Python erzeugt): die Teile der neuen
Angriffe und neue Bewegungen für die vier Bosse.

- `v2/assets/bosswerk.glb` (PC) und `bosswerk_mobil.glb` (Quest) mit Fernstufen in `…_fern.bin`: 29 Bausteine `BW_…` – Wurzeln,
  Eicheln, Ranken und Pilze (Wald), Spieße, Zapfen und Frostkralle (Eis), Erzspitzen, Totenhand, Wurfhacke, Sprengfass und
  Geisterlore (Mine), Sandsteinspitzen, Sonnenobelisk und Sonnenscheibe (Wüste), Obsidianspitzen und Meteor (Glut).
- `ForestGiant`, `FrostColossus`, `SkeletonCoalMiner` und `ScarabKing` in den Ordnern ihrer Ebenen: 25 neue Clips, neue Fernstufen.
- Code: `v2/js/bosskampf.js` (Angriffssystem, rechnet beim Gastgeber), `v2/js/bosse.js` (die vier Kampfpläne), `v2/js/bosswerk.js`
  (alle Effekte). Fehlt `bosswerk.glb`, laufen die Kämpfe ohne Stacheln und Brocken weiter.

## Minibosse (alle Ebenen)

**Paket „Minibosse“, vom Projektinhaber bereitgestellt** (eigener Entwurf, prozedural in Python erzeugt); die Rechte liegen
beim Projektinhaber. 20 Modelle:

- **Figuren:** `morgenhain/ThornBoar` (Grimmhauer), `reifkrone/FrostGiant` (Hrodgrim), `erzherz/CrystalWidow` (Veshra und ihre Brut),
  `duenenglanz/SandGolem` (Khaz-Ur), `glutthron/EmberKnight` (Vharok), jeweils mit `_mobil` für die Quest. Die Fernstufen
  aller Figuren in `figuren*_fern.bin` sind dafür neu gebildet.
- **Geschosse und Lagerteile** liegen mit im Bausatz `bosswerk*.glb`: Dornpfeil, Erdbrocken, Netzballen, Kristallsplitter, Steinfaust,
  Glutkugel, Flammensichel, Furche, Suhle, Wurzelstock, Kokon, Ei, Netze, Duellstele und Glutschwert.

## Gepackte Modelle

Alle GLB-Dateien unter `v2/assets/` sind mit der freien Erweiterung `EXT_meshopt_compression` gepackt (201 → 61 MB, Bilder
unverändert). `v2/js/lader.js` ist der gemeinsame Lader mit dem passenden Decoder. Neue Modelle werden so eingebaut:

- `node tools/assets/glb_pack.mjs datei.glb …` (braucht `npm i meshoptimizer@0.22`, Ordner in der Umgebungsvariable `MESHOPT`).
  `--flach` lässt bei flach schattierten Modellen die Normalen weg (Kreaturen, Magier, Raureif, Sonnengrab, Nordlicht,
  Sonnenfeuer), `--ordnung` erhält die Reihenfolge der Ecken (nötig, wo der Code Teile nach ihr einfärbt, etwa Buchrücken).
  Ungepackte Dateien lädt das Spiel genauso.
- `stage1.glb` ist in zwei Dateien geteilt (`tools/assets/glb_teilen.mjs`): `stage1_schloss.glb` mit 20 Bausteinen und den Stoffen
  `MI_Brick`, `MI_UnevenBrick`, `MI_Plaster` und `MI_WoodTrim`, lädt mit `hub.glb` vor der ersten Ebene (`ladeKlein` in `main.js`), nicht
  schon vor dem Hauptmenü. Der Rest wird nur noch gebraucht, wenn ein hochaufgelöstes Kit fehlt. Nutzt das Spiel sonst irgendwo einen
  weiteren Baustein des Grasland-Kits, gehört er in `stage1_schloss.glb`; ohne ihn meldet die Konsole „Baustein fehlt“.
- Blender kann die gepackten Dateien nicht öffnen. Die ungepackten Fassungen liegen in der Git-Geschichte (Stand `97ce436`).

## Verlustfreie Packung (`RWZ1`)

GitHub Pages erlaubt höchstens 1 GB je Seite. Deshalb liegen Modelle und Listen (`.glb`, `.bin`) zusätzlich verlustfrei gepackt in `v2/assets`, unter ihrem alten Namen.
Das Spiel packt sie beim Laden aus (`v2/js/packung.js`, eingehängt in `lader.js` und `hole()`), rohe Dateien gehen genauso.

- **Packen** läuft in `node tools/fassung.mjs` von selbst mit. Neue Dateien also einfach roh hineinlegen.
- **Auspacken** vor Blender oder Python: `node tools/assets/packen.mjs auf [Dateien oder Ordner]`. Ergebnis ist Byte für Byte die ursprüngliche Datei.
- Werkzeuge in Node lesen mit `lesen(datei)` aus `packen.mjs`, das nimmt beides.
- `tools/assets/packen.json` merkt sich, bei welchen Dateien sich das Packen nicht lohnt.

Listen speichern den Abstand zur vorigen Zahl, erst alle unteren, dann alle oberen Bytes: 82 → 12 MB. Alles zusammen: 1.038 → 784 MB, je Ebene auf der Brille rund ein Drittel weniger zu laden.

## Wasser (Ebene 1 bis 4)

Neues Wasser samt 20 Modellen rund ums Ufer (Vorsatz `WA_`), vom Projektinhaber bereitgestellt.

- `v2/assets/wasser.glb` und `wasser_mobil.glb` (Quest), dazu `wasser_fern.bin` und `wasser_mobil_fern.bin`: Seerosen, Lotus, Kois, Fischschwarm, Enten, Libellen, Ufersteine, Rohrkolben, Treibholz, Steg mit Laterne, Ruderboot.
  Eisfische springen in Ebene 2 aus aufgebrochenem Eis (`Springfisch` in `wasser.js`), blinde Höhlenfische ziehen durch die Oase in Ebene 4.
- `v2/assets/wasser/wellen.jpg` (32 Bilder Wellenneigung und Lichtnetz), `grund.jpg` (Kiesgrund), `eis.jpg` (Risse, Blasen, Reif).
- Fehlt eine Datei, zeichnet die Welt ihr früheres Wasser bzw. Eis.

## Zauberbilder (Schloss)

Zehn bewegte Gemälde mit echter Tiefe, vom Projektinhaber bereitgestellt.

- `v2/assets/zauberbilder.glb` und `zauberbilder_mobil.glb` (Quest). Jedes Bild ist ein Netz und ein Zeichenaufruf samt Rahmen und enthält eine Dreiecksliste für nah und eine für fern (ab 13 m, Quest ab 6,5 m).
- `v2/js/zauberbilder.js` lädt und bewegt sie. Gezeichnet werden nur Bilder in Räumen, die man gerade sieht (`schloss.js`).
- `v2/assets/schlossbilder.glb` und `schlossbilder_mobil.glb` (Quest): die vier Bilder der Schlafzimmer (Phönixnest, Sternenwal, Pilzdorf, Mondkatze), selbst gebaut im selben Format mit `tools/bilder` (`rahmen.mjs`, `bauen.py`, danach `tools/assets/glb_pack.mjs --ordnung`). Der Goldrahmen stammt aus `zauberbilder.glb`, die Namensschilder aus den Umrissen der Schrift Liberation Serif Bold (SIL OFL).
- Fehlt die Datei, hängen die früheren Gemälde an der Wand.

## Sternenwerk (alle Tafeln und Anzeigen)

Plastische Oberfläche mit zwölf Bauteilen, vom Projektinhaber bereitgestellt.

- `v2/assets/sternenwerk.glb` und `sternenwerk_mobil.glb` (Quest): Rahmen, Knopf, Siegel, Edelstein, Glasröhre, Armschiene, Schwingen, Zeigerstern und drei Lebensbalken. **Nicht mit Meshopt oder gltf-transform bearbeiten**, die Reihenfolge der Dreiecke wird gebraucht.
- `sternensiegel/werk/`: 13 Bilder für Startmenü, Fenster und Ladeanzeige.
- `v2/assets/schrift/`: Cinzel und Alegreya Sans (SIL Open Font License, Lizenztexte liegen dabei). Das Spiel lädt keine Schrift mehr von Google.
- Fehlt der Bausatz, zeichnet das Spiel die flachen Tafeln.

## Weltenkarte und Runenkodex

Neue Holo-Karte und neues Zauberbuch für die linke Hand, vom Projektinhaber bereitgestellt.

- `v2/assets/karte_1.glb` bis `karte_5.glb`, je auch `_mobil` (Quest): die Bausteine der Ebenen als Miniaturen. Ein Baustein, den es dort noch nicht gibt, fehlt nur auf der Karte.
- `v2/assets/sternenwerk*.glb`: enthält jetzt auch Buch, Kartenring, Schild und Zeichen der Karte (21 Stücke, ersetzt die Fassung aus „Sternenwerk“).
- `v2/assets/buchseite.webp`: Pergament mit Blattgold.
- **`sternenwerk*.glb` und `karte_*.glb` nicht mit Meshopt oder gltf-transform bearbeiten**, Shader und Karte lesen feste Stellen darin.
- Fehlt eine Kartendatei, erscheint die alte Karte (`holomap_alt.js`). Fehlt der Bausatz, erscheint das alte Buch.

## Runenmagier (Figuren, Gesichter, Blick)

Die zehn Magier und der Händler, neu modelliert, vom Projektinhaber bereitgestellt.

- `v2/assets/magier/<Figur>.glb`: Modell mit acht Bewegungen und dem Schmuck der Skins (`Schmuck2` bis `Schmuck6`), je auch `_mobil` (Quest). `<Figur>_<Skin>.webp` ist das Farbbild des Grundskins.
- `v2/assets/magier/Haendler*`: Händler Mirko.
- **Gesichtsknochen** (`Kiefer`, `Mund`, `Winkel±1`, `Braue±1`, neben `Auge±1` und `Lid±1`): `blick.js` hebt darüber die Brauen, lächelt Umstehende an und bewegt die Lippen zur
  Stimme des Mitspielers (`voice.js`, `stimme(slot)`). Ohne diese Knochen fällt nur die Mimik weg. Die Glanzpunkte in den Augen setzt ebenfalls `blick.js`, sie gehören nicht zum Modell.
- `v2/assets/mages/` bleibt als Ersatz: Spielstände speichern diese Pfade, und fehlt eine neue Datei, erscheint das alte Modell.
- **Nicht mit gltf-transform bearbeiten**: Blick und Skins suchen Knochen und Stoffe über ihre Namen.

## Prunk-Skins

`v2/assets/magier/prunk/` (50 Figuren in je zwei Fassungen, dazu `Teile.webp`, `Kreise.webp`, `Karten.webp`; 102 MB): vom Projektinhaber
bereitgestellt; die Rechte liegen beim Projektinhaber. PC 61.000–65.000 Dreiecke, Quest 15.000–19.000. Geladen wird nur der Skin, der zu sehen ist.
Die Farbbilder der 50 abgelösten Skins sind gelöscht (in der Git-Geschichte bis `2cfbd36`); fehlt ein Prunk-Modell, erscheint das alte aus `v2/assets/mages/`.

## Himmel und Wetter

`v2/assets/himmel/` (38 Bilder, 16 MB): vom Projektinhaber bereitgestellt; die Rechte liegen beim Projektinhaber. Gerechnete Karten für Wolken,
Decken, Milchstraße, Mond, Planeten, Ringe, Korona, Schneekristalle, Dunst und das Tal vor den Schlossfenstern. Fassungen mit `_m` sind für die
Quest (zusammen 3,9 MB); jede Ebene lädt nur, was ihre Stimmungen brauchen.

## Zauberwerk (alle 50 Zauber der Spieler)

Neue Modelle, Effekte und Bewegungen für alle Zauber, vom Projektinhaber bereitgestellt. Werte, Reichweiten und Netzwerk sind unverändert.

- `v2/js/zauberwerk.js`: Effektmodul (Modelle, Hüllen, Bänder, Wogen, Siegel, Funken), sammelt alles eines Bilds in wenigen Zeichenaufrufen. `v2/js/zauberkunst.js`: die 50 Zauber.
- `v2/assets/zauberwerk*`: Modelle für PC und Quest (`_mobil`), Fernstufen (`_fern.bin`) und zwei Bildtafeln.
- **`zauberwerk_siegel.webp` nicht neu komprimieren**: Jeder Farbkanal trägt ein eigenes Muster.
- **Neuer Zauber:** in `zauberkunst.js` `kunst('id', { cast, flight, impact, area, beam })` ergänzen. Fehlt ein Eintrag oder das Kit, zeigt das Spiel den alten Effekt aus `v2/assets/spells/`.
- **Zweites Kit (Eigenbau, CC0):** `tools/zauber/modelle.py` baut in Blender `v2/assets/zauberwerk2.glb` und `_mobil.glb` (Vulkan, Fuchs, Baumhüter, Steinfaust, Felsschild, Gespenst, Urdrache, Schwerter und mehr); danach mit `tools/assets/glb_pack.mjs` packen. `v2/js/zauberkunst2.js` zeichnet die 30 neuen Zauber, `v2/js/zauberwesen.js` enthält ihre Regeln (läuft nur beim Gastgeber).
- **Signaturen:** `v2/js/zauberkunst3.js` legt über jeden der 50 ersten Zauber eine eigene Figur am Stab (`zier`) und einen großen Moment beim Einschlag (`dazu`): Rauchpilz, Drachenköpfe, Sensenmann, Delfine … Alles aus den beiden Kits, ohne neue Dateien. Was dichter als 1,5 m vor der Kamera leuchtet, wird durchsichtig (`NAH` in `zauberwerk.js`), damit kein Zauber die eigene Sicht nimmt.
- Eigene Ergänzung: Beim Wirken entfallen die alten Funken an der Stabspitze, Flächenzauber zeigen dort ihren Zauberkreis (`RuneBridge.stab`), und am eigenen Stab leuchtet der Kern schwächer, damit das Ziel zu sehen bleibt.

## Zauberstäbe, Anhänger und Leuchtspuren

Vom Projektinhaber bereitgestellt (eigene Modelle, Paket „Zauberstäbe“): 19 Stäbe, 23 Anhänger, 9 Leuchtspuren und das Siegel beim Einrasten.

- `v2/assets/zauberstaebe/`: je Stab (`Rosenhain.glb`) und Anhänger (`A_zahn.glb`) eine Fassung für PC und eine für die Quest (`_mobil`), gemeinsames Farb- und Reliefbild,
  `Bilder.webp` (Tafel am Stabständer: Reihenfolge `WANDS`, `CHARMS`, `TRAILS`, 8 je Zeile, 160 px; bei neuen Einträgen neu erzeugen).
- `v2/js/staebe.js` (Stab, Anhänger, Funken) und `v2/js/spur.js` (Leuchtspur, Siegel). Geladen wird nur, was angelegt ist, schon im Schloss (daher nicht in `vorrat.js`).
- `v2/assets/staebe/` und die alten Stäbe in `custom.glb` bleiben als Ersatz, falls eine Datei fehlt. Funken brauchen `zauberwerk_funken.webp`.

## Schatzkammer: Beute, Hände, Robe und Schutzhüllen

Vom Projektinhaber bereitgestellt (eigene Modelle, Paket „Schatzkammer“): zwei Tränke, vier Schriftrollen, Münzen, Schlüssel, Seele, Lichtsäule, zwei Handschuhe, Robe, Gürtel, Oberarm und drei Schutzhüllen.

- `v2/assets/schatzkammer/`: je Modell eine Fassung für PC und eine für die Quest (`_mobil`). Farbbild und Relief kommen aus `v2/assets/zauberstaebe/`. Die Bewegungen der vier Hände (je acht Haltungen, 12 s) rechnet `tools/figuren/haende.mjs`, vom Projektinhaber bereitgestellt.
- `v2/js/beute.js` (Fundstücke, Lichtsäulen, Hüllen), `v2/js/haende.js` (Hände), `v2/js/leib.js` (Robe, Gürtel, Oberarme).
- **Neues Fundstück:** Eintrag in `FUND` und `PICK_ART` (`beute.js`) und eine Datei gleichen Namens. Fehlt eine Datei, erscheint das alte Modell aus dem Kit.

## Lebendige Welten: Bauten, Pflanzen, Möbel und Tiere

Vom Projektinhaber bereitgestellt (eigene Modelle, Paket „Lebendige Welten“): 68 Modelle und 21 Tiere für das Schloss und alle fünf Ebenen.

- `v2/assets/lebenswelt/w0…w5`: je Welt ein Baukasten (0 Schloss, 1 Grasland, 2 Frosttal, 3 Mine, 4 Wüste, 5 Höllenschlund), für PC und Quest (`_mobil`), dazu Fernstufen (`_fern.bin`).
- Tiere als eigene Dateien (`hase`, `huhn`, `igel`, `schaf`, `waldkauz`, `pinguin`, `robbe`, `mammut`, `kamel`, `maulwurf`, `schlosskatze` …), Fernstufen gesammelt in `figuren_fern.bin`.
- `v2/assets/creatures/azgoroth_mobil_fern.bin`: Fernstufe beider Drachen für die Quest (nach jeder Änderung an den Quest-Dateien neu: `KLEIN=0.12 VOLL=20000 node tools/assets/figurstufe.mjs azgoroth_mobil_fern.bin 0.26 0.03 AzgorothQuest.glb AzgorothPhoenixQuest.glb`).

## Nachbesserungen (vom Projektinhaber bereitgestellt)

Neu gebaute Bausätze `morgenhain`, `erzherz`, `duenenglanz` und `glutthron` (PC und `_mobil`, dazu die Fernstufen), Pilzfechter und Dornenschütze mit geradem Blick. Namen und Maße sind gleich geblieben. Modell und `_fern.bin` gehören immer zusammen. Die Rückseite aller Tafeln mit Rahmen zeichnet `js/sternenwerk.js` als Sternkarte.

Zauberstäbe, Anhänger und Beute sind seit Paket 21 rundum geschlossen, dünne Teile (Federn, Blätter, Flügel) beidseitig. Relief aus GLB-Dateien: Eigene Materialien übernehmen `normalScale` vom geladenen Material (`m.normalScale.copy(s.normalScale)`), sonst liegt das Relief kopfüber im Licht.

## Feinschliff der Bausteine (Paket 25, vom Projektinhaber bereitgestellt)

Runde Formen, Gesichter, Bemalung und Ornamente der Bausteine aller fünf Ebenen sind neu aus den vollen Modellen verkleinert.

- `v2/assets/<ebene>_plus.glb` (PC) und `<ebene>_mobil_plus.glb` (Quest) ersetzen beim Laden gleichnamige Bausteine des Hauptkits (`zusatzHD` in `hd.js`). Bilder und Stoffe kommen vom Hauptkit. Kit und `_fern.bin` gehören immer zusammen.
- **Baustein ändern:** Hauptkit und Zusatzkit prüfen. Steht der Name in einem `_plus`, gilt diese Fassung.
- Pflanzen mit einzeln bewegten Zweigen bleiben im Hauptkit: Jeder Zweig wäre ein eigener Zeichenaufruf.
- Werkzeuge: `tools/assets/voll_kit.mjs` (volle Modelle sammeln), `kit_schonend.mjs` (verkleinern, mit Gewichten für Lichtrichtung und Eckfarben), `kit_dazu.mjs` (Kits vereinen), `stufen.mjs`, `zwischenstufe.mjs` und `weitstufe.mjs` (Fernstufen).

## Bosswerk und Mine (Paket 28, vom Projektinhaber bereitgestellt)

- `v2/assets/bosswerk.glb` und `bosswerk_mobil.glb` haben 51 Bausteine `BW_…`. Netze, Eier, Kokon, Trümmer (`*_Brocken`), `S_Block` und `G_Kugel` sind neu gebaut, der Rest ist neu aus den vollen Modellen verkleinert.
- Wegfliegende Splitter (`STUECKE` in `bosswerk.js`) nehmen die Weitstufe aus `bosswerk*_fern.bin`. Diese Stufe klein halten: Quest bis 34, PC bis 110 Stück gleichzeitig.
- `lagerDeko` in `minibosse.js` nimmt für die Ferne die zweite Fernstufe, nicht die Weitstufe, sonst verlieren Eier und Netze ihre Form.

## Bäume und Pflanzen (Paket 29, vom Projektinhaber bereitgestellt)

- Bäume und Büsche der Ebenen 1 und 2, Weide, Apfelbaum und Schmucktanne (`lebenswelt/w1`, `w2`) sowie Agave, Papyrus, Rohrkolben und Palmen der Ebene 4 haben neue mittlere und ferne Fassungen (`…_mittel`, `…_fern`). Stämme, Höhen und Kronenmaße sind gleich geblieben.
- Jede `…_fern`-Fassung hat in der `_fern.bin` des Kits eine Weitstufe: Der Kern der Krone bleibt ganz, die meisten Einzelblätter fallen weg. Fehlt sie oder passt sie nicht zum Netz, wird der Wald am Horizont voll gezeichnet (Ebene 1, Quest: über 100.000 Dreiecke mehr). Nach jedem Tausch einer Pflanze `pflanzenstufen.mjs` ausführen.

## Wüste auf der Quest (Paket 30, vom Projektinhaber bereitgestellt)

- 43 Bausteine der Ebene 4 haben in `duenenglanz_mobil` und `duenenglanz_mobil_plus` eine feinere nahe Fassung. Ab der ersten Fernstufe zeichnen sie ungefähr so viele Dreiecke wie vorher (`einzelstufen.mjs`), die `…_fern`-Fassungen sind unverändert. Der Grundriss liegt jetzt näher am PC-Modell, die Hindernisse in `umriss.js` gelten weiter.
- `DG_Uferstein1` bis `3` haben im Quest-Kit eine mittlere Fassung (`…_mittel`). Ufersteine und Schilf liegen in Zellen von 8 m statt alle in einer, sonst wird das ganze Ufer fein gezeichnet, sobald man an einer Stelle davorsteht (`steht` in `world4.js`).

## Frosttal auf der Quest (Paket 31, vom Projektinhaber bereitgestellt)

- 23 Bausteine der Ebene 2 haben in `reifkrone_mobil` und `reifkrone_mobil_plus` eine feinere nahe Fassung. 17 davon sind schonend verkleinerte PC-Modelle (`kit_schonend.mjs` aus `reifkrone_plus.glb` oder `reifkrone.glb`), sechs kommen aus dem Baukasten. Die `…_fern`-Fassungen sind unverändert.
- `RK_Eisklippe` hat dadurch auf der Quest denselben Grundriss wie am PC: Eine eigene PC-Form in `umriss.js` braucht sie nicht mehr.
- `RK_Tunnel` (Eishöhle) ist in `reifkrone` und `reifkrone_mobil` neu: Die Eisblöcke haben gefaste, helle Kanten. Beide Fassungen stammen aus demselben Netz.

## Höllenschlund auf der Quest (Paket 32, vom Projektinhaber bereitgestellt)

- 17 Bausteine der Ebene 5 haben in `glutthron_mobil` und `glutthron_mobil_plus` eine feinere nahe Fassung, schonend verkleinert aus den PC-Kits (`kit_schonend.mjs`, `PFX=GT`). Ihr Grundriss liegt höchstens 4 cm neben dem PC-Modell. Die `…_fern`-Fassungen sind unverändert.
- `GT_Aschefarn` ist mit `SCHUTZ=0.012` verkleinert (`Aschefarn:1900:0.012:0.03:0.1`): Ohne den Schutz verliert der Vereinfacher die drei schwebenden Funken und halbiert die Glutkugeln.
- `GT_Rippen` (Gerippe in der Lava) bleibt auf allen Entfernungen fein: Es ist 2,6-fach vergrößert, gröbere Stufen zeigen Knicke.

## Truhen (Paket 33, vom Projektinhaber bereitgestellt)

- `MH_Truhe_Korpus`/`_Deckel` und `EH_Truhe_Korpus`/`_Deckel` sind neu verziert (PC und Quest), `RK_Truhe` ist auf der Quest die PC-Stufe aus dem Baukasten.
- Truhen liegen nicht im StaticBatch. `truhenNetze` in `view.js` nimmt die zwei Fernstufen aus der `_fern.bin`: Quest ab 9 und 20 m, PC ab 16 und 32 m (`TRUHE_AB`). Fehlt die Liste oder passt sie nicht zum Netz, bleibt die Truhe überall fein.
- Die Rückseiten der Truhen sind einzeln neu gerechnet (`NUR=Truhe` für `tools/assets/rueckseiten.mjs`) und in die bestehenden `_rueck.bin` eingesetzt.

## Gleise, Wanduhr und Wegweiser der Mine (Pakete 34 und 35, vom Projektinhaber bereitgestellt)

- `EH_Gleis` hat ein Schotterbett zwischen den Schwellen, auf der Quest dazu Fuß, Steg und Kopf der Schiene. `EH_Gleis_Bruch` ist nur am PC feiner. Länge, Spurweite und Schwellenabstand sind gleich.
- `EH_Uhr` liegt jetzt in beiden Zusatzbausätzen (`erzherz_plus`, `erzherz_mobil_plus`): drei Zahnräder, Minutenstriche, Gewichte an Ketten. `EH_Wegweiser` ist auf der Quest die PC-Fassung (die Laterne hatte dort keine Streben).
- Die Rückseiten dieser Teile sind einzeln neu gerechnet und eingesetzt.

## Figuren ohne Löcher (Paket 36, vom Projektinhaber bereitgestellt)

- `rueck.bin` und `rueck_mobil.bin` in `creatures`, `morgenhain`, `reifkrone`, `erzherz`, `duenenglanz`, `glutthron`, `lebenswelt`, `magier` und `magier/prunk`: Dreiecke, die man in der Bewegung von hinten sieht (Klinge des Grabwächters, Beinschienen der Frostritter, Umhänge, Hutunterseiten, Federn). `v2/js/figurrueck.js` legt dort beim Laden ein Gegenstück an.
- Aussehen von vorn, Bewegungen und Hitboxen bleiben gleich, zusätzliche Zeichenaufrufe gibt es nicht.
- Erzeugt mit `tools/assets/figurrueck.cjs`. Nach jeder Änderung an einer Figur oder ihrer Fernliste für diese Datei neu ausführen. Passt eine Liste nicht, bleibt die Figur einseitig.

## Kampfarenen (`v2/assets/arena/`)

Eigene Modelle und Bodenbilder, mit `tools/arena/` erzeugt (Blender als Python-Modul, nur eigene Formen und Muster, keine fremden Vorlagen).

**Statuen (Paket 38, vom Projektinhaber bereitgestellt):** Eisritter (`a2_figuren`), Zwergenkönig und Gesicht des Schmelzofens (`a3_figuren`) und Drachenwächter (`a5_figuren`) liegen in eigenen Dateien mit eigenem Bild, jeweils für PC und Quest. Sie stehen genau dort, wo der Baustein gleichen Namens steht: `AR3_Koenig` ist Nische und Sockel, `AR3_KoenigFigur` der König darauf. Gerechnet werden sie ohne Blender mit `tools/arena/statue.py` und `figuren<Nr>.py`, nur aus eigenen Formen. Wird eine dieser Arenen neu gebacken, danach `bash tools/arena/figuren.sh <Nr>` ausführen, sonst stehen die alten Statuen in den neuen.

Feinschliff (Paket 37, vom Projektinhaber bereitgestellt): geglättete Leuchtbilder in allen zehn Dateien (`tools/arena/glutnach.py`, nach jedem Backen mit `packe.sh` erneut ausführen), Kristalle mit Kanten und Glanzlichtern (Ebene 3), Lavaströme aus den Drachenmäulern und höhere Rauchdecke (Ebene 5), Farbwechsel zum Bosskampf als Ring von der Mitte nach außen.

## Bauten der Ebenen (`v2/assets/bauten/`)

Nach dem Backen gleicht `tools/bauten/naht.sh <kit.glb>` die Feldgrenzen im Farbbild aus (sonst wirken Putz und Mauern wie gekachelt; schon angewendet auf alle Kits in `v2/assets/bauten/`, `dorf`, die Arenen `a1` bis `a5` und `schloss/hb`, `sb`; nicht zweimal nötig).

Eigene Modelle, mit `tools/bauten/` erzeugt (Blender als Python-Modul, nur eigene Formen und Muster, keine fremden Vorlagen). Je Kit ein Bild für Farbe, Relief und Leuchten: `b2` (Schloss der Ebene 2), `b2d` (Bergdorf, Mühle, Warte, Klippen), `b3` (Häuser und Werkbauten der Bergmannsstadt in Ebene 3), `b3d` (Förderturm, Pochwerk, Speicher, Runentor, Säulen, Felsenhäuser), `b3e` (Pflaster, Drehscheibenplatz, Stollen, Felskanzel, Wandsteg, Kristalldrusen), `b4` (Palast, Türme und große Häuser der Oasenstadt in Ebene 4), `b4d` (Stadtmauer, Tore, Aquädukt, Schöpfrad, Boot, Marktstände, Brunnen, Laternen, Pflaster), `b5` (Torhaus, Kettenbrücken, Kolossschmiede mit Fallhammer, Seelenkerker, Wachhaus, Statuen der Schwarzen Festung in Ebene 5), `b5f` (Zitadelle, Türme und Viadukt im Lavasee), jeweils `_mobil` für die Quest, `_fern.bin` und `_horizont.bin` mit den Fernstufen, `b2_karte.bin` bis `b5_karte.bin` mit den Miniaturen der Weltenkarte. Die roten Banner der Schwarzen Festung (`b5`, `b5f`) sind mit `tools/bauten/banner5.sh` nachgemalt (gleiche Malfunktion wie beim Bauen, 2,5-mal so viele Bildpunkte je Richtung).

## Museum und Sammlungsstücke (Paket 44, vom Projektinhaber bereitgestellt)

`v2/assets/schloss/sd.glb`, `sd_mobil.glb` mit `sd_fern.bin`, `sd_mobil_fern.bin` (gehören zusammen): 39 Sammlungsstücke im Schloss, dazu die fünf
Museumsbühnen als Theater mit Samtvorhang, Schabracke und Rampenlichtern (`v2/js/vorhang.js`, rein gerechnet, ohne Bilddateien).

- **Göttliche Zauber** (`v2/assets/zauberwerk3.glb`, `zauberwerk3_mobil.glb`): eigene Modelle, erzeugt mit `tools/zauber/goettlich.py`. Der Rubin entsteht im Spiel aus einer eigenen Form (`beute.js`).
- **Flugbesen** (`v2/assets/besen/`): sechs Besen und 60 Skins mit Skelett und je drei eigenen Bewegungen, vom Artist der Gruppe gebaut und vom Projektinhaber bereitgestellt. `Karten.webp` sind daraus selbst gerenderte Bilder für den Laden (6 Ränge × 11, je 160 px). Darstellung und Schweife: `v2/js/besenbild.js`.
- **Sechs Pyramiden** (`v2/assets/stage4_neu*.glb`, Bausteine `DG_Pyr<Art>_<Teil>`): Außenbauten, Hallen und 32 Prunkstücke für Ebene 4, vom Artist der Gruppe gebaut und vom Projektinhaber bereitgestellt.
- **Morgenbauten** (`v2/assets/stage1_neu*.glb`, Bausteine `MH_…`): 38 Modelle für Ebene 1 (Kapelle, Wassermühle, Schmiede, Gewächshaus, Riesenbaum, Baumhaus, Hängebrücke, Ruinen, Marktstände, Gärten, Bauernstube), vom Artist der Gruppe gebaut und vom Projektinhaber bereitgestellt.
- **Frostbauten** (`v2/assets/stage2_neu*.glb`, Bausteine `RK_…`): 40 Modelle für Ebene 2 (Eisgrotten-Baukasten, Langschiff, Jagdhütte, Walgerippe, Wasserfall, Steinkreis, Hunde und Schlitten), vom Artist der Gruppe gebaut und vom Projektinhaber bereitgestellt.
- **Tiefenhallen** (`v2/assets/stage3_neu*.glb`, Bausteine `EH_…`): 28 Modelle für die Hallen der Ebene 3 (Förderturm, Hochofen, Gießerei, Drehkran, Pumpwerk, Zwergentor, Zwergenwächter, Goldlager, Quellkopf, Kristalladern, Viadukt, Gerüst, Aufzug und mehr), vom Artist der Gruppe gebaut (Paket 76), vom Projektinhaber bereitgestellt.
- **Höllengänge** (`v2/assets/stage5_neu*.glb`, Bausteine `GT_…`): 22 bewegte Modelle für die Gänge der Ebene 5 (Schädelportal, Rippenbogen, Rückgrat, Titan, Höllenwächter, Wasserspeier, Fallgittertor, Höllenwand, Lavafenster, Feuerauge, Seelenkäfig, Kettenpfeiler, Kettenvorhang, Dornenbogen und mehr), vom Artist der Gruppe gebaut (Paket 77), vom Projektinhaber bereitgestellt.
- **Feine Bilder** (`v2/assets/fein/*.avif`, `zauberstaebe/Relief_mobil.webp`): 76 schärfere Fassungen vorhandener Bilder für die Brille, vom Artist der Gruppe gerechnet (Pakete 79 und 80), vom Projektinhaber bereitgestellt.
- **Nahkorn** (`v2/assets/nahkorn.webp`): Kachelbild für Stein, Putz und Holz aus der Nähe, vom Artist der Gruppe gerechnet (Paket 82), vom Projektinhaber bereitgestellt.
- **Felsentor der Wüste** (`DG_Ankunftstor` in `stage4_neu`, Paket 85), **feinere Schlossmöbel für die Brille** (Paket 84) und **genauere Bildkoordinaten** in 13 Bausätzen (Paket 86): vom Artist der Gruppe gebaut und vom Projektinhaber bereitgestellt.
- **Fernstufen der Wüste für die Brille** (Paket 87, sieben `.bin` zu `duenenglanz_mobil*` und `stage4_neu_mobil`): vom Artist der Gruppe gerechnet und vom Projektinhaber bereitgestellt.
- **Ferne Bauten der Ebenen 2 bis 5 ohne Streifen** (Paket 88, 21 `.bin`: `bauten/*_fern`, `bauten/*_horizont`, `reifkrone_mobil*_horizont`, `stage2_neu_mobil_fern`): vom Artist der Gruppe gerechnet und vom Projektinhaber bereitgestellt.
- **Auslagern der Netze anderer Ebenen** (`auslagern.js`): Vorschlag des Artists der Gruppe, um die gemeinsamen Geschosse ergänzt.
- **Herbstkronen im Wichteldorf und saubere Moosfelsen** (`laubwerk.js`, `morgenhain.js`): Vorschläge des Artists der Gruppe, geprüft und eingebaut.
- **Gezackte Tannen in Ebene 1 auf der Brille** (Paket 89, vom Artist der Gruppe): `laubwerk_mobil.glb` mit `laubwerk_mobil_fern.bin` und `laubwerk_mobil_horizont.bin` (gehören zusammen), dazu sparsamere Fernlisten für Dorf, Morgenhain und die großen Bauten (`dorf_mobil_horizont.bin`, `morgenhain_mobil_horizont.bin`, `stage1_neu_mobil_fern.bin`). Werkzeug: `tools/laubwerk/kronen.py`.
- **Kartenminiaturen** (`v2/assets/bauten/b*_karte*.bin`): Miniaturen der Bauten für die Weltenkarte, seit Paket 83 auch die aus `stage1_neu` bis `stage5_neu`, vom Artist der Gruppe gerechnet und vom Projektinhaber bereitgestellt.
- **Höhlenkit für Ebene 1 und 4** (`v2/assets/hoehle.glb`, `hoehle_mobil.glb`, Bausteine `HO_…`): Gänge, Kurven, Rampen, Kammern und Hallen, abgeleitet aus dem Eisgrotten-Baukasten der Frostbauten (vom Artist der Gruppe gebaut, vom Projektinhaber bereitgestellt). `tools/assets/hoehlenkit.mjs` erzeugt beide Dateien neu.

## Eichbart, der Waldriese (Eigenbau, neu)

`morgenhain/ForestGiant.glb` und `ForestGiant_mobil.glb`: Netz, Bilder, Skelett und 20 Clips sind mit den Skripten in `tools/eichbart/` erzeugt, ohne fremde Vorlagen. PC 65 000 Dreiecke, Brille 18 000, je 41 Knochen und ein Material.
