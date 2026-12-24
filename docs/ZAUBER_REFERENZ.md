# Zauber-Referenz für „Runenwächter 2“

Diese Liste beschreibt alle **50 Zauber**, die im Spiel stecken: was sie tun, wie sie im Code ablaufen und welche
Effekt-Teile ein Grafik-Werkzeug dafür liefern muss. Sie ergänzt `docs/ZAUBER_AUFTRAG.md` (Dateiformat und Grenzen).

## 1. Wie Zauber im Code funktionieren

- **Daten:** `v2/js/spells.js` – ein Eintrag je Zauber (`id`, Name, Element, Rune, Art `kind`, Zahlenwerte).
- **Wirkung:** `v2/js/sim.js` rechnet beim Spielleiter (Host) Treffer, Schaden, Flugbahnen. Clients rechnen nichts.
- **Aussehen:** `v2/js/spellfx.js` (+ `view.js`) zeigt, was die Simulation meldet. **Nur hier werden neue Effekte eingebaut.**
  - Geschosse: Die Simulation schickt 14-mal pro Sekunde Position und Tempo; die Darstellung setzt das Modell dorthin,
    dreht es in Flugrichtung und spielt `flight` in Schleife. Verschwindet das Geschoss, wird `impact` gespielt.
  - Alles andere: Die Simulation schickt ein Ereignis mit Ort, Richtung, Radius, Dauer und der Zauber-`id`;
    die Darstellung spielt `cast` / `area` / `beam` / `impact` passend skaliert ab.
- **Koordinaten:** Y oben, 1 Einheit = 1 m. Geschosse zeigen mit der Spitze nach **−Z** (Flugrichtung).
  Flächen/Ringe haben Radius 1 m und werden im Spiel auf den Radius skaliert; Strahl-Segmente sind 1 m lang entlang +Y.
- **Seltenheit:** Jeder Zauber gibt es in 4 Stufen (gewöhnlich, selten, episch, legendär). Höhere Stufen erhöhen nur Zahlen;
  legendär hat zusätzlich einen Sondereffekt (Spalte „Legendär“). Ein Effekt-Paket gilt für alle Stufen; optional darf
  eine legendäre Variante `<id>_leg.glb` mitkommen (kräftiger, goldener Rand).

## 2. Elemente und Farben

| Element | Farbe | Stimmung |
|---|---|---|
| Feuer | #ff7a20 | Flammen, Glut, Funken, Rauch, Hitzeflimmern |
| Eis/Wasser | #8fe4ff | Kristalle, Schnee, Frost, Tropfen, Nebel |
| Natur | #7ae06a | Blätter, Dornen, Blüten, Pollen, Gift (gelbgrün) |
| Sturm/Blitz | #7ab8ff | Blitze, Windstreifen, Funkenentladung |
| Schatten | #a060e0 | Rauch, Sicheln, Mondlicht, dunkler Kern mit lila Rand |
| Arkan | #d09aff | Runen, Sterne, Kristalle, Lichtringe (rosa-violett) |

## 3. Arten von Zaubern (was technisch passiert, welche Teile nötig sind)

| Art (`kind`) | Ablauf im Spiel | Benötigte Teile |
|---|---|---|
| Geschoss (`bolt`) | Fliegt vom Stab in Blickrichtung. Der Spielleiter bewegt es; die Darstellung folgt den Positionen. Trifft es, verschwindet es und der Einschlag wird gezeigt. | cast, flight (Schleife, Spitze nach −Z), impact |
| Kegel (`cone`) | Trifft sofort alle Gegner in einem Kegel vor dem Spieler (Länge = range, halber Öffnungswinkel = angle in Radiant). Ausgelöst an der Stabspitze, Richtung = Blick. | cast, area (Kegel, 1 m lang, Spitze am Ursprung, öffnet sich nach −Z; wird auf range skaliert) |
| Schutzhülle (`buff`) | Legt für dur Sekunden eine Hülle um den Zaubernden (Kugel ca. 1,1 m Radius um den Kopf, folgt dem Spieler). | cast, area (Hülle als Schleife) |
| Kette (`chain`) | Springt sofort vom Stab zum nächsten Gegner im Blick und dann weiter (jumps). Im Spiel kommt eine Punktliste [Stab, Gegner1, Gegner2 …]; zwischen je zwei Punkten wird ein Strahl gespannt. | cast, beam (Segment 1 m lang entlang +Y, wird gestreckt), impact (an jedem Gegner) |
| Welle (Heilung) (`pulse`) | Breitet sich vom Zaubernden aus und heilt alle Spieler im Radius. | cast, area (Ring am Boden, Radius 1 m, wird auf radius skaliert) |
| Schlag vom Himmel (`strike`) | Am Zielort erscheint zuerst eine Warnmarkierung (delay Sekunden), dann schlägt es mit Radius radius ein. | area (Warnring am Boden, Schleife), flight (fallendes Objekt von oben), impact |
| Turm (`turret`) | Stellt für dur Sekunden einen kleinen Turm (ca. 1,7 m hoch) vor den Spieler, der alle iv Sekunden auf Gegner in range schießt. | area (Turm, Schleife), flight (kleines Geschoss des Turms), impact |
| Ring um den Spieler (`nova`) | Explodiert sofort um den Zaubernden mit Radius radius. | cast, area (Ring am Boden, Radius 1 m, wird skaliert; 0,4–0,6 s, einmalig) |
| Fluch (`curse`) | Trifft den Gegner im Blick sofort und hängt für dur Sekunden ein Mal über ihn (Gegner nimmt amp-fachen Schaden). | cast, impact, area (Mal über dem Kopf des Gegners, Schleife) |
| Fläche am Spieler (`zone`) | Legt für dur Sekunden eine runde Fläche (radius) unter den Spieler. | area (Scheibe am Boden, Radius 1 m, Schleife) |
| Wand (`wall`) | Stellt eine Wand quer zur Blickrichtung (Länge 2×hl Meter) in range Metern ab; sie besteht dur Sekunden. | area (Wand 1 m lang entlang X, Schleife; wird in X auf die Länge gestreckt) |
| Dauerzauber (`channel`) | Wirkt solange gehalten (bis dur Sekunden), alle iv Sekunden ein Treffer. mode = cone (Kegel wie oben) oder ray (gerader Strahl bis zum Ziel). | cast, area oder beam (Schleife), impact (am Ziel) |
| Fläche am Zielort (`field`) | Legt am Zielort (bis range Meter entfernt; bei self am Spieler) eine runde Fläche mit radius für dur Sekunden. | area (Scheibe am Boden, Radius 1 m, Schleife) |
| Wand (`barrier`) | Wie Wand: quer zur Blickrichtung, Länge 2×hl, bleibt dur Sekunden. | area (Wand 1 m lang entlang X, Schleife), impact (Zerbersten am Ende) |
| Teleport (`teleport`) | Versetzt den Spieler bis range Meter nach vorn. Am Start bleibt ein Abbild, das nach 0,9 s explodiert (radius). | cast (am Start), impact (am Ziel), area (Abbild/Schatten, 0,9 s) |
| Falle (`trap`) | Legt eine Rune auf den Boden; läuft ein Gegner hinein, explodiert sie (radius). | area (Rune am Boden, Radius 1 m, Schleife), impact |

Alle Teile: `cast` 0,3–0,6 s am Stab · `impact` 0,4–1,0 s · `flight`/`area`/`beam` als nahtlose Schleife.

## 4. Alle Zauber

### Geschoss (`bolt`) – Teile: cast, flight (Schleife, Spitze nach −Z), impact

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `glutpfeil` | Glutpfeil | Feuer | Basiszauber | Schneller Feuerschuss | Schaden 14 · Tempo 27 m/s | – | glühende Pfeilspitze, Funkenschweif, kleine Stichflamme |
| `eissplitter` | Eissplitter | Eis/Wasser | Basiszauber | Drei Splitter, verlangsamen | Schaden 6.5 · 3 Geschosse (Streuung 0.13) · Tempo 24 m/s · verlangsamt 1.5 s | – | drei wirbelnde Kristalle, rieselnder Schnee, Splitterregen |
| `dornenwurf` | Dornenwurf | Natur | Basiszauber | Dorn, vergiftet über Zeit | Schaden 9 · Tempo 26 m/s · brennt/vergiftet 4 s | – | kreiselnder Dorn mit Blättern |
| `sternschnuppe` | Sternschnuppe | Arkan | Basiszauber | Zielsuchender Sternfunke | Schaden 12 · Tempo 24 m/s · zielsuchend (2.5) | – | wirbelnder Stern mit geradem Kometenschweif, zerplatzt fünfzackig |
| `hammerwurf` | Hammerwurf | Feuer | Basiszauber | Glühender Hammer mit kleiner Explosion | Schaden 17 · Tempo 19 m/s · Radius 1.4 m | – | sich überschlagender, glühender Schmiedehammer, Druckring am Boden |
| `wasserstrahl` | Wasserstrahl | Eis/Wasser | Basiszauber | Durchdringt einen Gegner und bremst kurz | Schaden 10 · Tempo 27 m/s · durchbohrt 1 · verlangsamt 0.8 s | – | gestreckter Wassertropfen, Fontäne beim Aufprall |
| `mondsichel` | Mondsichel | Schatten | Basiszauber | Sichel, schneidet durch zwei Gegner | Schaden 11 · Tempo 21 m/s · durchbohrt 2 · lebt 0.7 s · fliegt in Hüfthöhe | – | pendelnde Sichel aus Mondlicht, lila Staub |
| `feuerball` | Feuerball | Feuer | findbar | Explodiert und trifft Gruppen | Schaden 34 · Tempo 16 m/s · zielsuchend (1.5) · Radius 2.6 m | zerspringt in 3 Splitterbälle | brodelnde Kugel mit Flammenhülle, Feuer- und Rauchschweif, Explosion |
| `eislanze` | Eislanze | Eis/Wasser | findbar | Durchbohrt mehrere Gegner | Schaden 30 · Tempo 34 m/s · durchbohrt 3 · verlangsamt 2 s | friert das erste Ziel 2 s ein | lange Lanze mit Frostspirale |
| `schattenpfeil` | Schattenpfeil | Schatten | findbar | Geschoss mit Lebensraub | Schaden 24 · Tempo 28 m/s · heilt den Zaubernden | durchbohrt und heilt pro Treffer | schwarzer Kern mit lila Schlieren, implodiert |
| `arkanesalve` | Arkane Salve | Arkan | findbar | Fünf zielsuchende Pfeile | Schaden 9 · 5 Geschosse (Streuung 0.11) · Tempo 22 m/s · zielsuchend (4) | 9 Pfeile | kleine Runenkristalle mit kreisendem Ring |
| `glutregen` | Glutregen | Feuer | findbar | Fünf Brandgeschosse im Bogen | Schaden 15 · 5 Geschosse (Streuung 0.14) · Tempo 13 m/s · Radius 1.8 m · fliegt im Bogen | hinterlässt Brandflächen | taumelnde Glutbrocken im Bogen, hinterlassen Brandflächen |
| `phoenixfunke` | Phönixfunke | Feuer | findbar | Zielsuchender Funke | Schaden 32 · Tempo 17 m/s · zielsuchend (9) | springt bei Kill auf ein neues Ziel | kleiner Feuervogel mit schlagenden Flügeln |
| `gletscherspeer` | Gletscherspeer | Eis/Wasser | findbar | Schwerer Einzeltreffer | Schaden 70 · Tempo 30 m/s · verlangsamt 2.5 s | doppelter Schaden an Verlangsamten | gezackter Kristallspeer mit Frostnebel |
| `kugelblitz` | Kugelblitz | Sturm/Blitz | findbar | Langsame Kugel, zappt die Umgebung | Schaden 9 · Tempo 4.5 m/s · lebt 6 s · fliegt in Hüfthöhe | zwei Kugeln | langsame pulsierende Kugel in zwei Ringen, zuckende Blitze zu Gegnern |
| `windklinge` | Windklinge | Sturm/Blitz | findbar | Breite, durchschneidende Sichel | Schaden 26 · Tempo 22 m/s · durchbohrt 99 · lebt 0.85 s · fliegt in Hüfthöhe | kehrt wie ein Bumerang zurück | breite durchsichtige Schneide, Windstreifen |
| `schwarmruf` | Schwarmruf | Natur | findbar | Vier zielsuchende Glühkäfer | Schaden 11 · 4 Geschosse (Streuung 0.22) · Tempo 13 m/s · zielsuchend (7) | 8 Käfer, markieren ihre Ziele | drei summende Käfer pro Geschoss |

### Kegel (`cone`) – Teile: cast, area (Kegel, 1 m lang, Spitze am Ursprung, öffnet sich nach −Z; wird auf range skaliert)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `flammenwoge` | Flammenwoge | Feuer | Basiszauber | Kurzer Feuerkegel | Schaden 26 · Reichweite 7 m · Winkel ±0.7 rad | – | rollende Flammen und Glut |
| `windstoss` | Windstoß | Sturm/Blitz | Basiszauber | Stößt Gegner zurück | Schaden 10 · Reichweite 8 m · Winkel ±0.75 rad · stößt zurück | – | weiße Windstreifen, Staub, Blätter |
| `schattenklinge` | Schattenklinge | Schatten | Basiszauber | Naher Hieb mit Lebensraub | Schaden 16 · Reichweite 4.5 m · Winkel ±0.65 rad · heilt den Zaubernden | – | aufschwingender lila Sichelbogen |
| `sturmfront` | Sturmfront | Sturm/Blitz | findbar | Druckwelle im Kegel | Schaden 30 · Reichweite 10 m · Winkel ±0.8 rad · stößt zurück | zieht Gegner danach zusammen | graublaue Böe mit Blitzen |

### Schutzhülle (`buff`) – Teile: cast, area (Hülle als Schleife)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `frostschild` | Frostschild | Eis/Wasser | Basiszauber | Blockt Geschosse, halbiert Nahkampf | Dauer 3.5 s | – | Eiskristalle, blaue Hülle |
| `nachtschleier` | Nachtschleier | Schatten | Basiszauber | Kurz unsichtbar: Gegner verlieren dich | Dauer 4 s | – | einströmender Rauch, lila Hülle |
| `steinhaut` | Steinhaut | Natur | findbar | 50 % weniger Schaden | Dauer 6 s | wirft Nahkampfschaden zurück | Staubring, braune Hülle |

### Kette (`chain`) – Teile: cast, beam (Segment 1 m lang entlang +Y, wird gestreckt), impact (an jedem Gegner)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `funkenschlag` | Funkenschlag | Sturm/Blitz | Basiszauber | Springt auf zwei Ziele | Schaden 13 · Reichweite 24 m · 2 Sprünge | – | dünner gelber Zickzack-Funke |
| `sonnenstrahl` | Sonnenstrahl | Feuer | Basiszauber | Lichtstrahl, trifft sofort | Schaden 15 · Reichweite 30 m · 1 Sprünge | – | gerader goldener Lichtbalken |
| `kettenblitz` | Kettenblitz | Sturm/Blitz | findbar | Springt auf 3 Gegner | Schaden 28 · Reichweite 30 m · 3 Sprünge | +3 Sprünge | dicker blauer Blitz mit Verästelungen |

### Welle (Heilung) (`pulse`) – Teile: cast, area (Ring am Boden, Radius 1 m, wird auf radius skaliert)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `heilendebluete` | Heilende Blüte | Natur | Basiszauber | Heilt alle im Umkreis | Heilung 22 · Radius 7 m | – | Blütenspirale, grüner Ring |

### Schlag vom Himmel (`strike`) – Teile: area (Warnring am Boden, Schleife), flight (fallendes Objekt von oben), impact

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `sternenregen` | Sternenregen | Arkan | Basiszauber | Sterne stürzen auf den Zielort | Schaden 30 · Radius 2.4 m · Vorwarnung 0.5 s | – | mehrere fallende Sterne |
| `meteor` | Meteor | Feuer | findbar | Großer Einschlag am Zielort | Schaden 80 · Radius 4 m · Vorwarnung 1 s | 3 Nachmeteore | großer Feuerbrocken, Rauchpilz |
| `donnerschlag` | Donnerschlag | Sturm/Blitz | findbar | Blitz vom Himmel | Schaden 48 · Radius 2.6 m · Vorwarnung 0.4 s | betäubt 1,5 s | Blitz von oben, Entladung am Boden |
| `seelenernte` | Seelenernte | Schatten | findbar | Explosion, Kills geben Mana | Schaden 42 · Radius 3.5 m · Vorwarnung 0.35 s | Kills lassen Heilseelen fallen | kreisende Sense, aufsteigende Seelen |

### Turm (`turret`) – Teile: area (Turm, Schleife), flight (kleines Geschoss des Turms), impact

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `runenturm` | Runenturm | Feuer | Basiszauber | Kleiner Turm, schießt 7 s | Schaden 8 · Reichweite 16 m · Dauer 7 s · alle 0.6 s | – | kleiner Steinturm mit orangem Kristall |
| `arkanesgeschuetz` | Arkanes Geschütz | Arkan | findbar | Kristallturm, schießt 10 s | Schaden 11 · Reichweite 20 m · Dauer 10 s · alle 0.55 s | zwei Türme | kleiner Steinturm mit violettem Kristall |

### Ring um den Spieler (`nova`) – Teile: cast, area (Ring am Boden, Radius 1 m, wird skaliert; 0,4–0,6 s, einmalig)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `flutring` | Flutring | Eis/Wasser | Basiszauber | Welle um dich, verlangsamt | Schaden 14 · Radius 5 m · verlangsamt 2.5 s | – | Wasserring, hochspritzende Tropfen |
| `lichtblitz` | Lichtblitz | Feuer | Basiszauber | Blendet und betäubt Gegner um dich | Schaden 8 · Radius 5.5 m · betäubt 1.2 s | – | gleißender Blitz mit Strahlenkranz |
| `frostnova` | Frostnova | Eis/Wasser | findbar | Eisring um dich | Schaden 24 · Radius 6 m · verlangsamt 3.5 s | Gegner zerspringen in Splitter | Eisstacheln schießen aus dem Boden |

### Fluch (`curse`) – Teile: cast, impact, area (Mal über dem Kopf des Gegners, Schleife)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `mondfluch` | Mondfluch | Schatten | Basiszauber | Ziel nimmt 30 % mehr Schaden, 6 s | Schaden 6 · Reichweite 28 m · Dauer 6 s | – | Mondsichel über dem Gegner |
| `fluch` | Fluch der Schwäche | Schatten | findbar | Ziel nimmt 40 % mehr Schaden, 8 s | Schaden 8 · Reichweite 30 m · Dauer 8 s | springt bei Tod auf den Nächsten | sich zuziehende Bannringe (rot/lila) |

### Fläche am Spieler (`zone`) – Teile: area (Scheibe am Boden, Radius 1 m, Schleife)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `heilquell` | Heilquell | Natur | findbar | Heilzone für die Gruppe | Heilung 9 · Radius 3.2 m · Dauer 5 s | belebt Gefallene in der Zone | grüne Scheibe, aufsteigende Lichtpunkte |

### Wand (`wall`) – Teile: area (Wand 1 m lang entlang X, Schleife; wird in X auf die Länge gestreckt)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `flammenwand` | Flammenwand | Feuer | findbar | Brennende Linie, 6 s | Schaden 18 · Reichweite 14 m · Länge 8 m · Dauer 6 s | die Wand wandert langsam vorwärts und brennt 8 s | Flammenwand mit Glut |

### Dauerzauber (`channel`) – Teile: cast, area oder beam (Schleife), impact (am Ziel)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `drachenatem` | Drachenatem | Feuer | findbar | Gehaltener Feuerkegel, 2 s | Schaden 7 · Reichweite 8 m · Winkel ±0.5 rad · Dauer 2 s · alle 0.2 s · brennt/vergiftet 3 s | der Brand greift auf Nachbarn über | heller Feuerstrahl (Dauer) |
| `arkanerstrahl` | Arkaner Strahl | Arkan | findbar | Gehaltener Strahl, 2,5 s | Schaden 8 · Reichweite 30 m · Dauer 2.5 s · alle 0.2 s | teilt sich auf 2 Ziele | violetter Strahl, teilt sich |

### Fläche am Zielort (`field`) – Teile: area (Scheibe am Boden, Radius 1 m, Schleife)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `blizzard` | Blizzard | Eis/Wasser | findbar | Sturmzone am Zielort, 5 s | Schaden 12 · Radius 4.5 m · Reichweite 30 m · Dauer 5 s · verlangsamt 1.2 s | doppelte Fläche | Schneetreiben, Windböen |
| `dornenranken` | Dornenranken | Natur | findbar | Fesselt am Zielort, 3 s | Schaden 8 · Radius 3 m · Reichweite 26 m · Dauer 3 s · fesselt | greift auf Nachbarn über | Dornen wachsen aus dem Boden |
| `giftwolke` | Giftwolke | Natur | findbar | Giftzone, 6 s | Schaden 10 · Radius 3.5 m · Reichweite 26 m · Dauer 6 s | Tote hinterlassen eine neue Wolke | grüne Giftschwaden |
| `zeitblase` | Zeitblase | Arkan | findbar | Gegner und Geschosse 70 % langsamer | Radius 6.5 m · Dauer 6 s | eigene Abklingzeiten laufen doppelt so schnell | Kuppel mit kreisenden Lichtpunkten |

### Wand (`barrier`) – Teile: area (Wand 1 m lang entlang X, Schleife), impact (Zerbersten am Ende)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `eiswall` | Eiswall | Eis/Wasser | findbar | Barriere, 6 s | Schaden 12 · Reichweite 12 m · Länge 6.4 m · Dauer 6 s · verlangsamt 2 s | explodiert am Ende | Eisblöcke |

### Teleport (`teleport`) – Teile: cast (am Start), impact (am Ziel), area (Abbild/Schatten, 0,9 s)

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `schattenschritt` | Schattenschritt | Schatten | findbar | Teleport bis 12 m | Schaden 45 · Radius 4 m · Reichweite 12 m | hinterlässt ein explodierendes Abbild | lila Rauchwolken an Start und Ziel, Abbild |

### Falle (`trap`) – Teile: area (Rune am Boden, Radius 1 m, Schleife), impact

| id | Name | Element | Start | Wirkung | Werte | Legendär | Aussehen heute |
|---|---|---|---|---|---|---|---|
| `runenfalle` | Runenfalle | Arkan | findbar | Falle, explodiert bei Kontakt | Schaden 55 · Radius 3.2 m · Reichweite 16 m | 3 Fallen | leuchtende Rune am Boden |

## 5. Hinweise für die Gestaltung

- Jeder Zauber muss sich von den anderen **seiner Art und seines Elements** klar unterscheiden (Form, nicht nur Farbe):
  z. B. Glutpfeil (dünn, schnell) vs. Feuerball (große Kugel) vs. Phönixfunke (Vogel) vs. Hammerwurf (Hammer).
- Basiszauber werden sehr oft gewirkt (alle 0,5 s): leicht und kurz halten. Große Zauber (Meteor, Frostnova,
  Kettenblitz) dürfen aufwendig sein.
- Geschosse mit `count` erscheinen mehrfach gleichzeitig (bis 9) – pro Geschoss sparsam bleiben.
- In VR sieht man Effekte aus nächster Nähe (cast am Stab, 0,5 m vor dem Auge) und aus 20 m Entfernung (Einschläge).
- Keine Lichtquellen in den Dateien; Leuchten über unbeleuchtete/emissive Materialien und additive Mischung.
