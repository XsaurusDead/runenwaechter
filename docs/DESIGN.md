# Runenwächter 2 – Spielkonzept

Stand: spielbar unter `v2/` mit Online-Koop für bis zu 4 Spieler: Hub-Schloss mit Globus, Zauberladen, Skin-Laden
und eigenem Zimmer, 10 Magier mit je 6 Skins, alle 55 findbaren, 5 mythischen und 5 göttlichen Zauber, XP und Skilltree, Münzen, Erfolge und Freischaltungen,
4 Schwierigkeitsgrade, alle 3 Ebenen, Nebel-Timer. Abschnitt 4 und Teile von 9, 11 und 12 beschreiben den
früheren Stand mit 5 Magiern; maßgeblich ist Abschnitt 10a.
Dieses Dokument ist die verbindliche Vorlage für den weiteren Bau.
Die bisherige Version bleibt unter der Hauptadresse spielbar, bis Version 2 sie ablöst. Version 2 entsteht im Ordner `v2/`
und ist dann unter `https://xsaurusdead.github.io/runenwaechter/v2/` testbar.

## 1. Was bleibt, was neu ist

Bleibt: VR für die Meta Quest im Browser (WebXR), Zaubern durch Zeichnen, Koop für bis zu 4 Spieler mit Lobby-Code,
magische Kreaturen, Spielbarkeit im Browser mit Maus und Tastatur zum Testen.

Neu: Hub-Schloss mit Bibliothek, Laden und eigenem Zimmer; feste Welten statt Zufallsstages; Charaktere mit eigenen
Basiszaubern; 55 findbare Zauber in 4 Seltenheiten, dazu 5 mythische; Erfolge und Freischaltungen; nur ein Zauberstab (rechts);
Ausdauer und Sprint; Tränke zum Aufschrauben; Anzeige auf dem linken Handrücken; Nebel nach 15 Minuten.

## 2. Stil und Technik

- **Stil:** stilisierte Fantasy mit bemalten Texturen (siehe `docs/stilprobe/`). Der Look von „Hogwarts Legacy“ ist
  fotorealistisch und für einen Konsolen-Grafikchip gebaut. Im Quest-Browser ist das nicht erreichbar. Das Ziel ist
  deshalb dieselbe Stimmung (Fachwerk, Laternenlicht, Schlossbibliothek) in einem einheitlichen, gemalten Stil.
- **Assets:** frei nutzbare CC0-Pakete von Quaternius (Dorf, Natur, Requisiten, Ruinen, Tiere, Monster) und
  KayKit (Skelette, Möbel). Quellen und Lizenzen stehen in `docs/ASSETS.md`. Was fehlt (Minen-Bausatz mit Stützbalken,
  Gleisen und Loren, Globus, Lavafälle, Zauberhüte, Trankflasche mit Korken, Zauberstäbe), wird in Blender gebaut.
- **Pipeline:** `tools/assets/` wandelt die Rohpakete mit Blender in kompakte GLB-Dateien um (Texturen verkleinert,
  Materialien zusammengelegt). Für die Quest kommen dazu: vereinfachte Fern-Modelle, Instanzierung, zusammengefasste
  Geometrie, einmalig berechnete Schatten.
- **Leistungsziel Quest 3:** 72 Bilder pro Sekunde, höchstens rund 150 Zeichenaufrufe und 250.000 Dreiecke pro Auge.
  Die Stilprobe braucht noch 1.100 bis 2.000 Aufrufe und bis zu 1,1 Mio. Dreiecke; das Optimieren ist Teil von Phase 1.
- **Architektur:** wie bisher simuliert der Host die Welt, alle anderen zeigen sie an. So bleibt Koop von Anfang an möglich.

## 3. Kernmechanik

### Zaubern mit Einrasten
1. Abzug (rechts) halten und die Rune des Zaubers in die Luft zeichnen.
2. Das Spiel vergleicht laufend mit den Runen der **ausgerüsteten** Zauber (2 Basiszauber + bis zu 4 Slots).
3. Wird eine Rune erkannt, **rastet sie ein**: Ton, Vibration, der Stab leuchtet in der Zauberfarbe, eine Ziellinie erscheint.
   Größe, Neigung und kleine Wackler sind egal; verglichen werden Form, Richtungswechsel und Schnittpunkte (`runes.js`,
   Prüfung mit `node tools/runen/pruef.mjs`). Passen zwei Runen fast gleich gut, wartet das Spiel, bis die Zeichnung eindeutig ist.
4. Jetzt zielen. **Loslassen wirkt den Zauber.** Loslassen ohne Einrasten verpufft ohne Manakosten.
5. Jeder Zauber hat Manakosten und eine eigene Abklingzeit.

Da nur gegen höchstens 6 Runen verglichen wird, bleibt die Erkennung auch bei 80 verschiedenen Zeichen zuverlässig.

### Werte
- **Leben** 100. **Mana** 100, Regeneration 4 pro Sekunde (bisher 10), nach einem Zauber 1 Sekunde Pause.
- **Ausdauer** 100. Sprint (linken Stick eindrücken, im Browser Umschalt) kostet 20 pro Sekunde, Regeneration 12 pro
  Sekunde nach 1 Sekunde Pause. Sprint: 1,7-faches Tempo.
- **Ein Zauberstab** in der rechten Hand. Die linke Hand greift (Tränke, Truhen, Türen) und trägt die Anzeige.

### Anzeigen
- **Linke Hand:** Die Armschiene (Holzschild mit Balken für Leben, Ausdauer und Mana) erscheint nur, solange der
  linke Abzug gehalten wird. Sonst ist die Hand leer und das Sichtfeld frei.
- **Skilltree:** erscheint auf Knopfdruck (Y-Taste links, im Browser Tab) als großes Hologramm vor dem Spieler. Runen, Kosten und
  Abklingzeiten der Zauber stehen im Zauberbuch (linker Abzug).
- Abklingzeiten der Slots zusätzlich klein am Stab (leuchtende Ringe).

### Heiltränke
Seltene Beute von Gegnern und aus Häusern. Man trägt bis zu 3 am Gürtel. Trinken: Flasche mit links greifen,
mit rechts den Korken greifen und abdrehen oder abziehen, dann die Flasche zum Mund kippen. Heilt 40 Leben über
2 Sekunden. Im Browser: Taste H.

## 4. Charaktere

Jeder Charakter hat 2 eigene Basiszauber (immer verfügbar, kein Slot) und 4 Kostüme (1 Start, 3 über Erfolge).

| Charakter | Element | Basiszauber 1 | Basiszauber 2 | Verfügbar |
|---|---|---|---|---|
| Aldric, Feuermagier | Feuer | Glutpfeil (schneller Schuss) | Flammenwoge (kurzer Kegel) | Start |
| Yselda, Frosthexe | Eis | Eissplitter (3er-Fächer, verlangsamt) | Frostschild (blockt 3 s Geschosse) | Start |
| Mirela, Sturmruferin | Sturm | Funkenschlag (springt auf 2 Ziele) | Windstoß (stößt Gegner zurück) | Start |
| Thorn, Hainwächter | Natur | Dornenwurf (Gift über Zeit) | Heilende Blüte (heilt Gruppe im Umkreis) | Erfolg „Wiesenwanderer II“ (Ebene 1 auf Mittel) |
| Nyx, Schattenweberin | Schatten | Schattenklinge (Lebensraub) | Nachtschleier (kurz unsichtbar) | Erfolg „Höllenbezwinger II“ (Ebene 3 auf Mittel) |

Thorn war ursprünglich an „Lebensretter I“ gebunden. Das hätte ihn für Solo-Spieler unerreichbar gemacht, deshalb
hängt er jetzt an Ebene 1 auf Mittel. Runen der Basiszauber: senkrechter, waagerechter, steigender und fallender
Strich, Dach, Winkel, Schild, Gamma (Γ), Keil (<) und Sieben (7).

## 5. Die 55 findbaren und 5 mythischen Zauber

Ein Zauber kann in Runs nur auftauchen, wenn er im Zauberladen freigeschaltet wurde (150 Münzen). In welcher der
4 Seltenheiten er aus der Truhe kommt, ist Fundglück:

| Seltenheit | Farbe | Grundchance | mit Fundchance 10 | Schaden | Abklingzeit | Besonderheit |
|---|---|---|---|---|---|---|
| Gewöhnlich | Grau | 88 % | 64 % | 100 % | 100 % | – |
| Selten | Blau | 8 % | 24 % | 125 % | 90 % | – |
| Episch | Lila | 3 % | 9 % | 155 % | 80 % | – |
| Legendär | Gold | 1 % | 3 % | 190 % | 70 % | Spezialeffekt (siehe Tabelle) |

Die Schwierigkeit vervielfacht die Chancen für Selten, Episch und Legendär (×1 / ×1,25 / ×1,5 / ×2), die Boss-Truhe
noch einmal ×3. Garantierte Seltenheiten gibt es nicht, auch nicht bei der Startrolle einer Ebene.

**Verbesserungen im Zauberladen**, je freigeschaltetem Zauber einzeln (`UPGRADES` in `v2/js/spells.js`):

| Verbesserung | Stufen | je Stufe | Preis je Stufe | alle Stufen |
|---|---|---|---|---|
| Fundchance | 10 | +20 % der Grundchance (Legendär 1 % → 1,2 % … 3 %) | 50, dann je +25 | 1.625 |
| Schaden | 10 | +5 % Schaden (höchstens +50 %) | 50, dann je +25 | 1.625 |
| Zauberzeit | 5 | −6 % Abklingzeit und Haltezeit beim Einrasten (höchstens −30 %) | 100, dann je +50 | 1.000 |

Zauber ohne Schaden verbessern an derselben Stelle ihre eigene Wirkung: Heilquell heilt mehr, Steinhaut schützt mehr
(50 % → 65 %), Zeitblase bremst stärker (70 % → 80 %). Die Verbesserungen gehören dem Spieler und gelten für jede
Seltenheit des Zaubers. Basiszauber lassen sich nicht verbessern.

Findet man einen Zauber, den man schon trägt, in besserer Seltenheit, ersetzt er den alten auf demselben Platz. Ist er
nicht besser, wird die Rolle zu Münzen (10 / 25 / 60 / 150); im Koop bleibt sie liegen, solange ein Mitspieler sie
gebrauchen kann.

Man trägt 4 Slots. Findet man einen fünften Zauber, wählt man, welchen man tauscht (oder lässt ihn liegen).
Zwei der vier Slots kann man am Lesepult im eigenen Zimmer schon vor dem Run füllen: gewöhnlich, mit den
eigenen Verbesserungen. Bessere Seltenheiten gibt es nur als Fund.

| # | Zauber | Element | Wirkung | Rune | Legendär-Effekt |
|---|---|---|---|---|---|
| 1 | Feuerball | Feuer | Geschoss mit Explosion | Kreis | zerspringt in 3 Splitterbälle |
| 2 | Meteor | Feuer | großer Einschlag am Zielort | Quadrat | 3 Nachmeteore |
| 3 | Flammenwand | Feuer | brennende Linie, 6 s | Welle | Wand wandert langsam vorwärts, brennt 8 s |
| 4 | Glutregen | Feuer | 5 Brandgeschosse im Bogen | Krone | hinterlässt Brandflächen |
| 5 | Phönixfunke | Feuer | zielsuchender Funke | Haken | springt bei Kill auf neues Ziel |
| 6 | Drachenatem | Feuer | gehaltener Feuerkegel, 2 s | Spirale | Brand greift auf Nachbarn über |
| 7 | Eislanze | Eis | durchbohrendes Geschoss | Pfeil nach oben | friert erstes Ziel 2 s ein |
| 8 | Frostnova | Eis | Ring um dich, verlangsamt | Raute | Gegner zerspringen in Splitter |
| 9 | Blizzard | Eis | Sturmzone am Zielort, 5 s | Sechseck | doppelte Fläche |
| 10 | Eiswall | Eis | Barriere, 6 s | Torbogen | explodiert am Ende |
| 11 | Gletscherspeer | Eis | schwerer Einzeltreffer | Dreieck | doppelter Schaden an Verlangsamten |
| 12 | Kettenblitz | Sturm | springt auf 3 Gegner | Zickzack | +3 Sprünge |
| 13 | Donnerschlag | Sturm | Blitz vom Himmel | N-Blitz | betäubt 1,5 s |
| 14 | Kugelblitz | Sturm | langsame Kugel, zappt Umgebung | Acht | zwei Kugeln |
| 15 | Windklinge | Sturm | breite, durchschneidende Sichel | Halbmond | kehrt wie ein Bumerang zurück |
| 16 | Sturmfront | Sturm | Druckwelle im Kegel | W | zieht Gegner danach zusammen |
| 17 | Dornenranken | Natur | fesselt am Zielort, 3 s | S-Kurve | greift auf Nachbarn über |
| 18 | Giftwolke | Natur | Giftzone, 6 s | Tropfen | Tote hinterlassen neue Wolke |
| 19 | Heilquell | Natur | Heilzone für die Gruppe, 5 s | Herz | belebt Gefallene in der Zone |
| 20 | Schwarmruf | Natur | 4 zielsuchende Glühkäfer | Blatt | 8 Käfer, markieren Ziele |
| 21 | Steinhaut | Natur | 50 % weniger Schaden, 6 s | Haus | wirft Nahkampfschaden zurück |
| 22 | Schattenpfeil | Schatten | Geschoss mit Lebensraub | V | durchbohrt, heilt pro Treffer |
| 23 | Seelenernte | Schatten | Explosion, Kills geben Mana | Sanduhr | Kills lassen Heilseelen fallen |
| 24 | Schattenschritt | Schatten | Teleport bis 12 m | Ecke | hinterlässt explodierendes Abbild |
| 25 | Fluch der Schwäche | Schatten | Ziel nimmt 40 % mehr Schaden, 8 s | Auge | springt bei Tod über |
| 26 | Arkane Salve | Arkan | 5 Pfeile im Fächer | Stern | 9 Pfeile |
| 27 | Arkaner Strahl | Arkan | gehaltener Strahl, 2,5 s | Angelhaken | teilt sich auf 2 Ziele |
| 28 | Zeitblase | Arkan | Gegner und Geschosse 70 % langsamer | Kelch | eigene Abklingzeiten laufen doppelt so schnell |
| 29 | Runenfalle | Arkan | Falle, explodiert bei Kontakt | Schleife | 3 Fallen |
| 30 | Arkanes Geschütz | Arkan | Kristallturm, schießt 10 s | Omega | zwei Türme |
| 31 | Feuerrad | Feuer | Brennendes Rad rollt los und prallt von Wänden ab | Kleeblatt | wächst, kehrt um und rollt zu dir zurück |
| 32 | Vulkanschlot | Feuer | Ein Vulkan bricht am Zielort aus und schleudert 5 s Lavabomben | Zauberhut | endet in einem gewaltigen Ausbruch |
| 33 | Flammenfuchs | Feuer | Ein Geisterfuchs jagt 8 s lang Gegner | M | zwei Füchse, jeder Kill verlängert die Jagd |
| 34 | Zündrune | Feuer | Sprengrune haftet am Ziel und zündet nach 1,8 s | Schlüssel | springt auf bis zu drei Nachbarn über |
| 35 | Frostsphäre | Eis | Schwebende Kugel, sprüht Eissplitter in alle Richtungen | Drei | zerplatzt am Ende in einem Eissturm |
| 36 | Lawine | Eis | Schneewalze reißt Gegner mit | Treppe | hinterlässt ein Eisfeld, das bremst und schadet |
| 37 | Eissarg | Eis | Schließt ein Ziel 3 s in Eis ein und zerspringt | T | die Splitter frieren alle im Umkreis ein |
| 38 | Kristallkranz | Eis | Sechs Kristalle kreisen um dich und fangen Geschosse ab | Fahne | am Ende schießen alle auf die nächsten Gegner |
| 39 | Wirbelsturm | Sturm | Tornado zieht Gegner hinein und wirbelt sie herum | Locken | lädt sich auf und schleudert Blitze |
| 40 | Donnerspeer | Sturm | Der Speer bleibt stecken und ruft drei Blitze | Blitz | sieben Blitze, jeder stärker als der vorige |
| 41 | Sturmschritt | Sturm | Du rast als Blitz durch deine Gegner hindurch | Pfeil nach rechts | jeder Kill lädt den Zauber sofort neu |
| 42 | Gewitterwolke | Sturm | Eine Wolke folgt dir und trifft die nächsten Gegner | Natter | ihre Blitze springen auf drei Ziele über |
| 43 | Baumhüter | Natur | Ein Baumriese kämpft 14 s für dich und lenkt Gegner ab | Ypsilon | stampft Wurzeln aus dem Boden, die fesseln |
| 44 | Pilzring | Natur | Riesenpilze schleudern Gegner weg und vergiften sie | Pilz | ihre Sporen heilen dich und deine Mitspieler |
| 45 | Felsdornen | Natur | Steinspitzen brechen in einer Linie aus dem Boden | Zinnen | drei Linien als Fächer |
| 46 | Steinfaust | Natur | Eine Riesenfaust schlägt aus dem Boden und betäubt | Hammer | eine zweite Faust schlägt von oben zu |
| 47 | Seelenkette | Schatten | Kettet vier Gegner aneinander: Schaden trifft alle | Kreuzband | kettet jeden Gegner im Umkreis |
| 48 | Rabenschwarm | Schatten | Raben umkreisen das Ziel und hacken 6 s auf es ein | R-Rune | jeder Kill lässt den Schwarm wachsen |
| 49 | Schreckgespenst | Schatten | Ein Riesengeist schreit, Gegner fliehen 3 s | Trichter | Fliehende nehmen 50 % mehr Schaden |
| 50 | Blutpakt | Schatten | Opfert 15 Leben: 8 s lang mehr Schaden | Herzschlag | jeder Kill heilt dich |
| 51 | Sensenwirbel | Schatten | Eine Riesensense kreist zweimal um dich und richtet Schwache hin | Vier | jede Hinrichtung schenkt eine weitere Runde |
| 52 | Spiegelbild | Arkan | Dein Abbild wiederholt 9 s lang deine Zauber | Falter | zwei Abbilder |
| 53 | Machtkreis | Arkan | Im Kreis zaubert ihr stärker und Mana lädt schneller | Odal | Geschosse aus dem Kreis durchbohren Gegner |
| 54 | Prisma | Arkan | Ein Kristall dreht sich und zerlegt Licht in sechs Strahlen | Sigma | zwölf Strahlen in zwei gegenläufigen Kränzen |
| 55 | Zeitumkehr | Arkan | Gibt dir das Leben der letzten Sekunden zurück | Fünf | rettet dich 10 s lang einmal vor dem Tod |

**Mythische Zauber** (dunkelrot, 0,5 % je Truhe, unabhängig von Schwierigkeit und Freischaltung). Sie lassen sich weder kaufen noch
verbessern und sind sofort so stark wie ein voll ausgebauter legendärer Zauber. Beim Fund steigt eine rote Lichtsäule auf.

| # | Zauber | Wirkung | Rune |
|---|---|---|---|
| M1 | Blutmond | Ein Blutmond geht auf: 10 s lang stürzen Mondstrahlen auf alle Gegner, jeder Kill heilt dich | Blutsichel |
| M2 | Singularität | Ein Schwarzes Loch verschlingt alles im Umkreis und bricht als Supernova zusammen | Labyrinth |
| M3 | Zorn des Urdrachen | Der Urdrache fliegt über das Schlachtfeld und brennt eine Schneise hinein | Klauen |
| M4 | Thron der tausend Klingen | Schwerter erheben sich hinter dir und regnen auf alle Gegner, zuletzt fällt das Königsschwert | Schwert |
| M5 | Weltenstille | Die Zeit steht 5 s still. Danach trifft aller Schaden noch einmal | Zeitknoten |

**Göttliche Zauber** (weißes Gold). Mirko verkauft sie auf der Seite „Göttlich“ für je einen Rubin. Danach trägt man sie als Startzauber; aus Truhen
fallen sie nie, und sie haben nur eine Stufe. Rubine lassen nur Bosse fallen (1 %, `GOETTLICH.rubin`); ein Rubin zählt für jeden in der Gruppe und fliegt nach
kurzem Schweben von selbst zum nächsten Spieler. Im Übungssaal darf man alle fünf ohne Rubin ausprobieren.

| # | Zauber | Wirkung | Rune |
|---|---|---|---|
| G1 | Urknall | Alles Licht erlischt und stürzt in einen Punkt, dann 980 Schaden im Umkreis von 26 m; eine Galaxie schießt 7 s lang Sterne auf den Rest | Ringplanet |
| G2 | Weltenbaum | Ein goldener Baum wächst in den Himmel: Wurzeln durchbohren 12 s lang Gegner, sein Licht heilt alle und belebt Gefallene | Weltesche |
| G3 | Auge der Götter | Am Himmel öffnet sich ein Auge, sein Strahl folgt 8 s lang dem Stab | Sonnenauge |
| G4 | Ruf des Leviathan | Der Boden wird zum Meer, die Seeschlange springt sechsmal durch die Gegner, zuletzt kommt die Flut | Dreizack |
| G5 | Tor nach Walhall | Aus dem goldenen Tor stürmen sieben Walküren, die sich ihre Ziele selbst suchen | Ahnenkrone |

Die Runen der Basiszauber sind einfache Striche und Winkel (senkrecht, waagerecht, diagonal, Dach, Winkel),
damit der Standardangriff schnell geht. Genaue Formen werden beim Bau gegen die Erkennung getestet.

## 6. Hub: das Magierschloss

Zwei Stockwerke mit fünfzehn Räumen rund um eine große Bibliothek. Alles, was sich benutzen lässt, geht mit dem **rechten Abzug** (Browser:
Klick); in den Ebenen zaubert derselbe Abzug. Ein Druck auf den rechten Stick (Browser: K) öffnet die **Schlosskarte**: beide Stockwerke
mit Sinnbild, Name und Zweck jedes Raums und allen Spielern. Wer auf einen Raum zeigt und abdrückt, den führt ein Irrlicht dorthin.

- **Große Bibliothek (Mitte):** runde Halle, 26 m Durchmesser, Regale auf zwei Etagen, darüber die **Glaskuppel** mit Sternenhimmel. Am
  **Weltenglobus** wählt man Ebene und Schwierigkeit; im Norden steht das Abenteuertor. Kamin, Lesetische, Rollleitern, fliegende Bücher.
- **Turm (oben, Süden):** Flur mit vier aneinandergrenzenden **Schlafzimmern**. Jeder Spieler wacht in seinem eigenen auf; das Türschild
  trägt seinen Namen. Spiegel mit echtem Spiegelbild, daneben die Tafel für Magier und Skin, dazu Bett, Schrank, Tagebuch und Tagestruhe.
  In jedem Zimmer hängt neben der Tür ein eigenes lebendiges Bild: Phönixnest, Sternenwal, Pilzdorf und Mondkatze. Dazu Persönliches
  passend zum Thema: Stofftier auf dem Kissen (knuddeln), Mobile über der Fensterbank (anstupsen), Lampe, Wandbord, Lichterkette, Pantoffeln.
- **Zauberladen** (Mirko): Zauber freischalten, verbessern, Startzauber wählen. **Stabmacherei** (Olwin): Stäbe, Anhänger, Leuchtspuren.
  **Kostümschneiderei** (Fadelia): Skins kaufen und anlegen, eine Figur führt sie vor. Die Tafeln sind beim Betreten schon offen, und der Händler erklärt beim ersten Besuch, was man hier tun kann.
- **Ruhmeshalle:** je Erfolg eine Trophäe (Schatten, Bronze, Silber, Gold, Kristall), in der Mitte der Ehrenpokal.
- **Museum der Kreaturen:** fünf Bühnen mit Vorhang, eine je Ebene, mit allen Gegnern und Bossen. Zeigen: Name, Leben, wie oft besiegt; Abzug: vorführen lassen.
  Unter der Decke hängt ein Drachenskelett, das Besuchern nachschaut und plaudert; auf Säulen liegen sechs Fundstücke (Erfolg „Kurator“).
- **Kaminsalon:** Zauberschach gegen die Burg oder einen Mitspieler, Funkenpfeile, Grammophon, Harfe, Tee.
- **Sternwarte (oben):** Fernrohr mit Himmelswundern zum Finden, Planetenwerk, Eule. **Wintergarten (oben):** Alraunen, Aquarium, Pflanzen gießen.
- **Übungssaal (oben, Westen):** Wer in den **Bannkreis** tritt, zaubert mit dem rechten Abzug wie in den Ebenen, Ziel sind drei **Strohpuppen** auf Federn.
  An der Tafel neben dem Kreis wählt man einen der 60 Zauber und eine Seltenheit, auch solche, die einem noch nicht gehören; die beiden Basiszauber des Magiers
  sind immer dabei. Kein Manaverbrauch, höchstens eine Sekunde Abklingzeit. Die **Schiefertafel** zeichnet die Rune vor, daneben die eigene mit Genauigkeit und
  Schaden. Umgehauene Puppen schnellen nach zwei Sekunden wieder hoch (Erfolg „Übungsmeister“). Mitspieler im Saal sehen die Zauber.
- **Verzauberter Haushalt:** sechs Ritterrüstungen, die den Kopf nach Besuchern drehen und auf Zuruf salutieren (die im Flur rühren sich nur,
  wenn niemand hinsieht); ein Besen, der rund um den Globus kehrt und jeden auf einen Rundflug bis unter die Glaskuppel mitnimmt (Abzug: schneller);
  ab und zu fällt ein Stern durch die Kuppel (aufheben bringt 5 Münzen, sonst kehrt ihn der Besen weg); Staubwedel, Kassenbuch und Strickzeug arbeiten allein.
  Erfolge „Sternsammler“, „Besenritt“, „Ritterschlag“.
- **Festschmuck** (1. Dezember bis 6. Januar nach dem Datum des Geräts, sonst wird davon nichts geladen): Tanne am Kamin mit vier Lichtstimmungen
  (antippen: Kerzenschein, Zuckerbunt, Polarlicht, Sternenlauf; Mitspieler sehen es), jeden Tag ein Päckchen mit 40 bis 70 Münzen (24. bis 26. Dezember,
  Silvester und Neujahr 150), vier Strümpfe in den Farben der Schlafzimmer, Schneekugel (schütteln lässt es unter der Kuppel schneien), Girlanden an der Empore,
  Kränze an den Zimmertüren, Bäumchen in Läden und Zimmern, eine Mütze für den alten Drachen und Wintergrüße der Ladenleute.
  Abschalten: `AN = false` in `festzeit.js`; ausprobieren mit `?fest=1` oder `?fest=0`. Bewusst ohne eigene Erfolge, damit man das ganze Jahr alles schaffen kann.
- Türen öffnen sich vor jedem Spieler und fallen hinter ihm zu. Katze streicheln, Bilder ansprechen, Bücher fangen, Feuer färben und mehr;
  was andere im Raum tun, sieht und hört man im Koop mit. Das Schloss ist die Lobby, bis der Host aufbricht.

## 7. Die Ebenen

Ebene 1 und 2 entstehen **bei jedem Run neu aus einem Seed** (Zufallskarte); der Host würfelt, alle Mitspieler
bauen dieselbe Karte. Ebene 3 (die Halle des Endbosses) ist fest.

### Ebene 1: Offenes Grasland
Blauer Himmel, Wolken, grüne Wiesen, Vögel und Wild, Bäume in vielen Arten, Wege mit Laternen, verlassene
Häuser zum Plündern (Truhen, Tränke, Zauber). Ziel: das **Dungeon-Tor** finden (Turmruine als weithin sichtbare
Landmarke) und den **Schlüssel** holen, den ein Boss in seinem Lager bewacht. Mit dem Schlüssel öffnet sich das Tor.
Alle Modelle stammen aus dem High-Poly-Paket Morgenhain (Technik: „High-Poly-Pakete je Ebene“, Dateien: `docs/ASSETS.md`).

### Ebene 2: Die verlassene Kohlemine
Dunkel, graublau-grünes Licht, Stützbalken, Gleise, Loren, Kohleflöze, eingestürzte und verfallene Gänge.
Aufgebaut als **Irrgarten** mit einem richtigen Weg und mehreren Sackgassen (in denen Beute liegt). Ziel: den
**Wächter** finden, der das Portal zu Ebene 3 bewacht.

### Ebene 3: Der Höllenschlund
Eine einzige große Halle über Lava, an den Außenwänden rundum **Lavafälle**. Hier wartet der **Endboss**.

## 8. Run-Regeln

- **Zeit:** 15 Minuten pro Ebene. Danach zieht langsam ein **Nebel** vom Rand her zusammen und drückt alle in
  Richtung Boss. Im Nebel nimmt man laufend Schaden.
- **Tod:** Am Boden liegende Spieler werden von Mitspielern wiederbelebt. Liegen alle, endet der Run.
- **Belohnung:** Münzen für jede abgeschlossene Ebene, mehr auf höherer Schwierigkeit. Gefundene Zauber gelten nur
  für den Run.

| Schwierigkeit | Gegner-Leben | Gegner-Schaden | Spawnrate | Pausen und Ansagen | Tempo | Angreifer zugleich | Münzen | Beute |
|---|---|---|---|---|---|---|---|---|
| Leicht | 55 % | 45 % | 65 % | ×1,5 | 88 % | 2 | ×1 | Grundchance |
| Mittel | 85 % | 75 % | 90 % | ×1,15 | 95 % | 3 | ×1,5 | Chance ×1,25 |
| Schwer | 125 % | 115 % | 115 % | ×1 | 100 % | 5 | ×2,2 | Chance ×1,5 |
| Experte | 180 % | 160 % | 140 % | ×0,9 | 105 % | 9 | ×3,5 | Chance ×2 |

Auch der Spieler hängt daran: Leben regeneriert je Sekunde 2,6 / 1,7 / 1,2 / 1,0 (Wartezeit nach einem Treffer 3 / 4 / 5 / 6 s), Mana 5,5 / 4,6 / 4 / 4;
auf Leicht beginnt man mit zwei Heiltränken und einem Manatrank. Gemessen gegen einen stehenden Spieler (Schaden je Minute, Rudel / Waldriese):
Leicht 370 / 209, Mittel 820 / 405, Schwer 1405 / 635, Experte 2064 / 941. Die Werte stehen in `progress.js` (`DIFFS`).

## 9. Erfolge und Freischaltungen

Am Anfang ist alles außer den drei Start-Charakteren und ihren Basiszaubern gesperrt. Mehrstufige Erfolge sind
**ein** Eintrag, der sich erweitert (z. B. Kreaturenjäger 100 → 500 → 1.500 …), nie mehrere Einträge.

| Erfolg | Stufen | Schaltet frei |
|---|---|---|
| Kreaturenjäger (Gegner besiegt) | 100 / 500 / 1.500 / 4.000 / 10.000 | Stabanhänger |
| Bosstöter (Bosse besiegt) | 1 / 10 / 30 / 75 | Zauberstäbe |
| Wiesenwanderer (Ebene 1 abgeschlossen) | Leicht / Mittel / Schwer / Experte | Zugang Ebene 2, Charakter Thorn, Kostüme |
| Grubenlicht (Ebene 2 abgeschlossen) | Leicht / Mittel / Schwer / Experte | Zugang Ebene 3, Kostüme |
| Höllenbezwinger (Ebene 3 abgeschlossen) | Leicht / Mittel / Schwer / Experte | Charakter Nyx, Kostüme |
| Marathon (alle 3 Ebenen in einem Run) | Leicht / Mittel / Schwer / Experte | goldener Zauberstab |
| Unberührt (Ebene ohne Schaden) | 1 / 2 / 3 verschiedene Ebenen | Kostüm „Geist“ |
| Wettlauf (Ebene unter …) | 8 / 6 / 4 Minuten | Stabanhänger „Sanduhr“ |
| Nebelläufer (Boss im Nebel besiegt) | einmalig | Kostüm „Nebelmantel“ |
| Purist (Ebene nur mit Basiszaubern) | Mittel / Schwer / Experte | Zauberstab „Urholz“ |
| Trankverächter (Ebene 3 ohne Trank) | einmalig | Stabanhänger |
| Überlebenskünstler (Run mit höchstens 10 % Leben beendet) | einmalig | Kostüm |
| Sammler (Zauber im Laden freigeschaltet) | 5 / 15 / 30 | Rabatt im Laden |
| Goldrausch (Münzen insgesamt verdient) | 1.000 / 5.000 / 20.000 / 50.000 | Kostüme |
| Legendär (legendäre Zauber gefunden) | 1 / 5 / 12 | Stab-Leuchtspuren |
| Volles Buch (Run mit 4 Zaubern in Episch oder besser beendet) | einmalig | Zauberstab „Sternenholz“ |
| Elementarmeister (je Element eigener Eintrag, 6 Stück: Kills mit dem Element) | 250 / 1.000 / 3.000 | Element-Kostüme und -Anhänger |
| Charaktertreue (je Charakter eigener Eintrag, 5 Stück: Ebenen abgeschlossen) | 5 / 20 / 50 | Kostüme des Charakters |
| Lebensretter (Mitspieler wiederbelebt) | 5 / 25 / 100 | Anhänger |
| Gefährten (Ebenen zu viert abgeschlossen) | 1 / 10 / 50 | Gruppen-Kostüm |
| Schatzsucher (Truhen und Häuser geplündert) | 25 / 100 / 400 | Anhänger |
| Kettenreaktion (Gegner mit einem Zauber besiegt) | 5 / 8 / 12 | Leuchtspur |
| Scharfschütze (Treffer aus über 30 m) | 10 / 100 | 100 Münzen, Zauberstab „Falkenfeder“ |
| Zeichenkünstler (Zauber gewirkt) | 500 / 5.000 / 25.000 | Anhänger |
| Makellose Rune (sehr sauber gezeichnete Zauber) | 50 / 500 | Leuchtspur |
| Kartograf (alle Sackgassen der Mine erkundet) | einmalig | Stabanhänger „Grubenlampe“ |

## 10. Bauphasen

| Phase | Inhalt | Ergebnis |
|---|---|---|
| 0 | Assets, Blender-Pipeline, Stilprobe, dieses Konzept | erledigt |
| 1 | Neues Grundgerüst in `v2/`: ein Stab, Einrasten-Zaubern, Mana/Ausdauer/Sprint, Handrücken-Anzeige, Zauberliste auf Knopf, Tränke; Ebene 1 komplett (Häuser, Laternen, Tiere, Gegner, Schlüssel-Boss, Tor); optimiert für die Quest | erledigt als Vorschau; Test auf echter Quest steht aus |
| 2 | Hub-Schloss (Bibliothek, Globus, Laden, Zimmer), 5 Charaktere mit Kostümen, alle 30 Zauber mit Seltenheiten und Tausch, Münzen, Erfolge, Freischaltungen, 4 Schwierigkeiten | erledigt als Vorschau; Test auf echter Quest steht aus |
| 3 | Ebene 2 (Mine als Irrgarten, Wächter), Ebene 3 (Lavahalle, Endboss), Nebel-Timer | erledigt als Vorschau; Test auf echter Quest steht aus |
| 4 | Koop für 4 (Schloss als Lobby, eigene Zimmer), Feinschliff, Leistung auf der Quest, Ablösung der alten Version | Version 2 ersetzt Version 1 |

## 10a. Stand: Online-Koop, zehn Magier, neue Gegner

**Online-Koop (bis 4 Spieler).** Im Startmenü erstellt einer eine Lobby und gibt den 5-stelligen Code weiter, die
anderen treten bei. Danach startet jeder selbst mit VR oder Browser und landet dort, wo der Host gerade ist (auch
mitten in einer Ebene). Die Verbindung läuft direkt zwischen den Geräten (WebRTC über PeerJS).
- Der Host rechnet die Welt und schickt 14-mal pro Sekunde einen Schnappschuss (Gegner, Geschosse, Beute, Nebel,
  Boss-Zustand, Lage aller Spieler). Truhen, Tor und Portale gehen als Ereignisse; wer später lädt, bekommt sie
  nachgereicht.
- Mitspieler gleichen sich laufend mit dem Host ab (Schloss oder Ebene, Nummer des Runs). Wer eine Nachricht
  verpasst oder langsamer lädt, wird dadurch nachgezogen. Das Laden einer Ebene hat eine Zeitgrenze; schlägt es
  fehl, geht es zurück ins Schloss.
- Nur der Host startet am Globus und entscheidet nach einer Ebene über „Weiter“ oder „Zurück ins Schloss“.
- Spieler können einander nicht verletzen: Zauber und Zonen der Spieler treffen nur Gegner.
- Gefallene werden wiederbelebt, wenn ein lebender Mitspieler 3 Sekunden bei ihnen steht. Liegen alle, ist der
  Run verloren. Gegner haben je weiterem Spieler 40 % mehr Leben.
- Jeder hat eigenes Leben, Mana, Tränke, Zauberplätze, Münzen und Erfolge. Zauberrollen fallen aus dem Vorrat und mit den
  Fundchancen dessen, der die Truhe öffnet; Schaden und Zauberzeit gelten für den, der zaubert.
- Mitspieler erscheinen als ihre Magier-Figur mit Namen; ein Lichtpunkt zeigt die Stabhand.

**Zehn Magier** (Modelle vom Projektinhaber, je 6 Skins):

| Magier | Element | Basiszauber 1 (Rune) | Basiszauber 2 (Rune) | Verfügbar |
|---|---|---|---|---|
| Aldren, Sternenmagier | Arkan | Sternschnuppe (T) | Sternenregen (Sigma) | Start |
| Kael, Feuerbeschwörer | Feuer | Glutpfeil (Strich senkrecht) | Flammenwoge (Dach) | Start |
| Niva, Frostkönigin | Eis | Eissplitter (Strich waagerecht) | Frostschild (Schild) | Start |
| Sylva, Waldhüterin | Natur | Dornenwurf (Strich schräg runter) | Heilende Blüte (Gamma) | Start |
| Tiko, Fuchszauberer | Sturm | Funkenschlag (Strich schräg hoch) | Windstoß (Winkel) | Wiesenwanderer II |
| Brann, Runenschmied | Feuer | Hammerwurf (Stufe) | Runenturm (M) | Grubenlicht I |
| Corvin, Rabenseher | Schatten | Schattenklinge (Keil) | Nachtschleier (Sieben) | Grubenlicht II |
| Naia, Gezeitenruferin | Eis | Wasserstrahl (Pfeil nach rechts) | Flutring (Fisch) | Schatzsucher I |
| Orin, Sonnenpriester | Feuer | Sonnenstrahl (Blitz) | Lichtblitz (Fünf) | Höllenbezwinger I |
| Vesper, Mondhexe | Schatten | Mondsichel (Ypsilon) | Mondfluch (Drei) | Höllenbezwinger II |

Der erste Skin jedes Magiers ist der Grundlook. Die fünf weiteren kauft man im **Skin-Laden** (Tafel und Puppe im
Zauberladen) für 300 / 500 / 800 / 1.200 / 2.000 Münzen und legt sie dort oder am Spiegel an. Die früheren, per
Code erzeugten Kostüme gibt es nicht mehr; Erfolgsstufen, die Kostüme gaben, geben jetzt Münzen. Ein alter
Spielstand wird übernommen (Aldric→Kael, Yselda→Niva, Mirela→Tiko, Thorn→Sylva, Nyx→Corvin).

**Neue Gegner und Bosse** (Modelle vom Projektinhaber, alle 18 sind im Spiel):

| Ebene | Boss | Gegner |
|---|---|---|
| 1 Grasland | Eichbart, der Waldriese (Forest Giant) | Dornenwolf, Dornenspinne, Haingeist, Dornenspäher, Sporenfechter |
| 2 Kohlemine | Morl, der Skelett-Kumpel (Skeleton Coal Miner) | Gruftritter, Laternengeist, Amethystskorpion, Höhlenfledermaus, Truhenschnapper (tarnt sich als Truhe) |
| 3 Lavahalle | Azgoroth, der Lavadrache (Lava Dragon) | Glutkobold, Glutkobra, Höllenhund, Magmaschläger, Sonnenauge |

Die Modelle bringen Stehen, Laufen und Angreifen mit. Das Sterben erzeugt das Spiel (`startDeath`/`updateDeath` in
`v2/js/view.js`): Treffer mit hellem Aufblitzen und Ruck nach hinten, Zusammenbruch (Aufrechte kippen nach hinten,
Vierbeiner und Krabbler auf die Seite, Schwebende fallen), dann löst sich der Körper von unten nach oben in Glut
der Zauberfarbe auf (rund 1,2 Sekunden). Bosse brauchen 3,4 Sekunden, beben und entladen sich dabei mehrfach.
Bosse tragen einen großen **Lebensbalken mit Namen** über dem Kopf. Er kommt aus dem Schnappschuss und ist damit
bei allen Spielern gleich.

## 10b. Stand: Musik, Zufallskarten, Fallen, neues Schloss

**Musik.** Zehn eigene Stücke, je 60 bis 90 Sekunden, als Schleife: Hauptmenü, Schloss, Ebene 1 bis 3, je ein
Boss-Stück pro Ebene, Pause und Endbildschirm. Die Stücke sind per Skript komponiert und gerendert
(`tools/music`), es gibt keine fremden Aufnahmen. Das Boss-Stück setzt erst ein, wenn der Boss auf die Spieler
losgeht; fällt er, läuft wieder das Stück der Ebene. Beim Wechsel wird weich übergeblendet, und jedes Stück merkt
sich, wo es war.

**Zufallskarten.** Der Host würfelt zu jedem Run einen Seed und schickt ihn mit; alle Geräte bauen daraus dieselbe
Karte (zum Testen: `?seed=123` an die Adresse hängen).
- *Grasland:* Startpunkt am Rand, Tor gegenüber, dazwischen Weiler, Hof, Hain, Teich, Lager des Waldriesen
  (Rauchsäule als Wegweiser), Turmruine, zwei **Wachtürme**, zwei Ruinen und ein Schrein – jedes Mal an anderer
  Stelle, mit anderem Gelände und anderen Wegen.
- *Wachtürme:* innen eingerichtet (Fässer, Regale, Bett, Tisch, Fackeln), über eine **Leiter** geht es durch eine
  Luke ins Obergeschoss, dort steht eine Truhe. Nahkämpfer erreichen einen oben nicht, Fernkämpfer schon.
- *Schrein der Waldgeister:* wer ihn betritt, löst eine Prüfung in zwei Wellen aus; danach ist die Schreintruhe
  entsiegelt. *Hinterhalte* lauern abseits der Wege.
- *Kohlemine:* Irrgarten aus 7 × 6 Streckenkreuzen. Eingang, Wächterhalle, richtiger Weg (dem Gleis nach),
  Sackgassen mit Beute, Ringschlüsse und der alte Teil entstehen aus dem Seed.

**Gefahren der Mine** (rechnet der Host, alle sehen dasselbe; Gegner trifft es genauso):
- **Schluchten:** eine abgerissene Gleisbrücke (Umweg nötig) und eine Bohlenbrücke auf dem richtigen Weg. Wer über
  die Kante tritt, stürzt, verliert Leben und steht wieder am Rand. Warnlampen markieren die Kanten.
- **Morscher Boden:** Bohlen über einem alten Schacht knarren und brechen kurz darauf ein; ein Sims bleibt stehen.
- **Dampf:** Ventile blasen im Takt quer durch die Strecke (vorher zischt es).
- **Druckplatten:** eine glimmende Rune am Boden; wer drauftritt, löst einen Steinschlag aus.
- **Rollende Lore:** kommt auf der längsten Gleisstrecke entgegen und zerschellt am Ende; das Wrack bleibt liegen.
- **Teilverbruch:** an einer Stelle liegt der halbe Querschnitt voll Geröll.

**Truhen** öffnen sich nicht mehr durch Annähern, sondern nur durch einen Zauber (Geschoss, Kegel, Welle, Kette).
Der Deckel klappt mit Schwung auf, Gold quillt heraus.

**Grafik für die Quest 3.** Bäume, Büsche und Felsen sind bis zum Horizont sichtbar und blenden nicht mehr ein:
ab etwa 58 m zeigt das Spiel denselben Baum als Fernstufe mit einem Drittel der Dreiecke, Gras ab 28 m als
leichtere Fernstufe bis 90 m. Laub und Gras wiegen sich im Wind. Mauerwerk, Holz, Rinde und Fels haben Normal-Maps,
die Texturen der Pakete liegen in voller Auflösung (1024) vor, der Boden hat eine Detailtextur. Der Fels der
Lavahalle trägt eine Feinstruktur aus Körnung und Rissen, die der Shader nach Weltkoordinaten auflegt. Typische Last im
Grasland: 500.000 bis 700.000 Dreiecke und 150 bis 220 Zeichenaufrufe je Auge (schlimmster Blick über die ganze
Karte: rund 1 Mio. und 340). Im Menü lässt sich die Qualität auf „mittel“ oder „niedrig“ stellen.

## 10c. Stand: Einstellungsmenü, Springen, Einrasten in Bewegung, Musik des Projektinhabers

**Belegung (Quest).** Rechter Abzug zaubern · **A springen** · **B Dash** · linker Stick laufen (drücken:
sprinten) · rechter Stick drehen (drücken: Weltenkarte) · **X Menü** · **Y Skilltree** · linker Abzug Zauberbuch · linker Griff Trank.
Im Browser: Leertaste springen, C Dash, Tab Skilltree, Esc oder O Menü.

**Einstellungsmenü** (X, im Browser O oder Esc; auch über das Pausenmenü). Eine schwebende Tafel, die man mit dem Stab bedient.
- *Ton:* getrennte Regler für Musik, Effekte und Umgebung, Anzeige des laufenden Stücks, „Nächstes Stück“.
- *Grafik:* Qualität (gilt ab der nächsten Ebene), Schärfe am Bildrand (Foveation, wirkt sofort), Auflösung in VR
  (gilt beim nächsten Start in VR), Anzeige von Bildrate, Zeichenaufrufen und Dreiecken.
- *Steuerung:* Drehen in Schritten von 30°, 45°, 90° oder weich; Vibration an/aus; Übersicht der Belegung.
- Allein hält das Spiel an, solange das Menü offen ist; im Koop läuft es weiter. Alles wird im Browser gespeichert.

**Springen.** Etwa 0,7 m hoch, kostet 8 Ausdauer. In der Luft fällt man nicht in die Tiefe: Mit Anlauf (Sprint) lassen
sich schmale Lücken wie der eingebrochene Boden der Mine überspringen. Mitspieler sehen den Sprung: Die Figur streckt
sich beim Absprung, neigt sich in der Luft vor und federt bei der Landung ein; dazu Geräusch, Staub und Vibration.

**Einrasten in Bewegung.** Eine Rune rastet ein, wenn die Stabspitze kurz (0,11 bis 0,14 s) in einer Kugel von 3,5 cm
verweilt. Gemessen wird relativ zum eigenen Körper, also unabhängig von Laufen, Drehen und Springen, und unabhängig
von der Bildrate. Vorher setzte jedes kleine Zittern die Zeit zurück, sodass es praktisch nur im Stehen klappte.

**Musik.** Die Stücke für Hauptmenü (2), Schloss (2), Ebene 1 (3), Ebene 2 (3), Bosse der Ebenen 1 und 2 (3, je Kampf
wird neu gelost) und Endboss (3) hat der Projektinhaber bereitgestellt. Hat ein Zustand mehrere Stücke, laufen sie
nacheinander. Ebene 3, Pause und Endbildschirm nutzen weiter die eigenen Stücke. Titel und Urheber stehen in
`docs/ASSETS.md` und im Einstellungsmenü.

**Schilder.** Die Namensschilder im Bestiarium sitzen bündig an der Deckplatte ihrer Sockel, die Sockel sind zur
Hallenmitte ausgerichtet, das Schild „Bestiarium“ hängt über den Bannern.

## 10d. Stand: Feinschliff an Texturen und Deko

- **Mine:** Die Erzadern sind neu gebaut (viele kleine, flache Goldeinsprengsel statt blasser Klötze) und sitzen bündig im
  Stoß. Was an der Wand hängt, wird an den echten Fels gesetzt; ist dort keine Wand, entfällt es. Die Kohleflöze stehen
  weniger weit vor, sind dunkler und setzen an Kammern und Kreuzungen aus.
- **Torbögen im Schloss:** Die Zwickel zwischen Spitzbogen und rechteckigem Durchgang sind ausgemauert (Bogenlinie aus
  dem Modell gemessen), dort ist keine Lücke mehr.
- **Lebendige Gemälde:** Fünf der sechs Bilder bewegen sich. Landschaft: Gras wogt, Wolkenschleier ziehen. Porträts: die
  Figur wiegt sich und blickt hin und her. Sternenbild: Sterne funkeln, eine Sternschnuppe zieht. Lavabild: Glut pulsiert,
  Hitze flimmert. Über allen steigen feine Zauberfunken auf.
- **Farbe für die Deko:** Tränke und Fläschchen haben farbiges Glas mit Korken, Bücher verschiedenfarbige Einbände,
  Schriftrollen Pergament mit rotem Band, Münzen und Kelche Gold, Kerzenhalter Messing, Vasen Glasur. Die Farben sind in
  die Eckfarben der Modelle gerechnet und gelten in allen Ebenen.
- **Kerzen:** Jede Kerze hat einen sichtbaren Wachsstumpf, eine kleine flackernde Flamme und einen zarten Lichthof (vorher
  verdeckte ein großer Leuchtpunkt alles). Unter der Empore hängen jetzt Messinglaternen an Ketten.

## 10e. Stand: Jeder Zauber sieht anders aus

Das Aussehen aller Zauber liegt in `v2/js/spellfx.js` (reine Darstellung, die Wirkung rechnet weiter der Spielleiter).
Drei Partikelgrößen stehen bereit: normale Funken, weiche Schwaden (Feuer, Nebel, Staub) und feine Funken (Schnee, Tropfen).

**Geschosse** – je eigenes Modell, eigener Schweif, eigener Einschlag:

| Zauber | Aussehen |
|---|---|
| Glutpfeil | glühende Pfeilspitze, Funkenschweif, kleine Stichflamme |
| Eissplitter | wirbelnde Kristalle, rieselnder Schnee, Splitterregen |
| Dornenwurf | kreiselnder Dorn, Blätter im Fahrtwind |
| Sternschnuppe | wirbelnder Stern mit schnurgeradem Kometenschweif, zerplatzt fünfzackig |
| Hammerwurf | sich überschlagender, glühender Schmiedehammer, Druckring am Boden |
| Wasserstrahl | gestreckter Tropfen, der Tröpfchen verliert, Fontäne beim Aufprall |
| Mondsichel | pendelnde Sichel aus Mondlicht, lila Staub, aufblitzender Schnitt |
| Feuerball | brodelnde Kugel mit rotierender Flammenhülle, Feuer- und Rauchschweif |
| Eislanze | lange Lanze mit Frostspirale |
| Schattenpfeil | schwarzer Kern mit wabernden Schlieren, fällt in sich zusammen |
| Arkane Salve | Runenkristalle mit kreisendem Ring, zerplatzen im Lichtring |
| Glutregen | taumelnde Glutbrocken mit Funken und Rauch |
| Phönixfunke | kleiner Feuervogel mit schlagenden Flügeln, steigt beim Treffer als Flamme auf |
| Gletscherspeer | gezackter Kristallspeer mit Frostnebel, zerbirst mit Frostring |
| Kugelblitz | pulsierende Kugel in zwei Ringen, aus der ständig Blitze zucken |
| Windklinge | breite, fast durchsichtige Schneide mit Windstreifen |
| Schwarmruf | drei summende Käfer, die umeinander kreisen |

**Kegel:** Flammenwoge (rollende Flammen, aufsteigende Glut), Windstoß (weiße Streifen, Staub, Blätter), Schattenklinge
(aufschwingender Sichelbogen), Sturmfront (graublaue Böe mit Blitzen), Drachenatem (heller Feuerstrahl).
**Ketten:** Funkenschlag (dünne gelbe Zickzack-Funken), Sonnenstrahl (gerader goldener Lichtbalken mit Gleißen),
Kettenblitz (dicker blauer Blitz mit Verästelungen).
**Wellen:** Flutring (Wasserring mit hochspritzenden Tropfen), Lichtblitz (gleißender Blitz mit Strahlenkranz), Frostnova
(Eisstacheln schießen aus dem Boden).
**Vom Himmel:** Sternenregen (fallende Sterne), Meteor (Feuerbrocken mit Rauchpilz), Donnerschlag (Blitz mit Bodenentladung),
Seelenernte (kreisende Sense, aufsteigende Seelen).
**Schutz und Flüche:** Frostschild (Eiskristalle), Nachtschleier (einströmender Rauch), Steinhaut (Staubring), Mondfluch
(Mondsichel über dem Ziel), Fluch (sich zuziehende Bannringe), Heilende Blüte (Blütenspirale).
**Flächen:** Heilquell, Giftwolke, Blizzard, Dornenranken, Zeitblase, Flammenwand und Brandflächen haben je eigene
Partikel; der Runenturm glüht orange, das Arkane Geschütz leuchtet violett. Explosionen sehen je Element anders aus.

## 10f. Stand: Tränke teilen, Manatränke, Regeneration, leichtere Basiszauber, bewegte Figuren

- **Tränke weitergeben:** In VR einen Trank vom Gürtel greifen und mit ausgestrecktem Arm loslassen (Browser: G für
  Heiltrank, B für Manatrank). Er fällt zu Boden; wer ihn ablegt, hebt ihn 4 s lang nicht selbst wieder auf.
- **Manatränke** (blau, bis zu 3): geben 60 Mana über 2 s. Gegner lassen mit je 7 % einen Heil- oder Manatrank fallen,
  Truhen enthalten zu 35 % einen Manatrank. Am Gürtel hängen Heiltränke auf der einen, Manatränke auf der anderen Seite.
- **Grundregeneration:** 1,0 bis 2,6 Leben pro Sekunde, sobald man 3 bis 6 s lang nicht getroffen wurde (je Schwierigkeit, Abschnitt 8).
- **Zauber-Angebot:** Nimmt ein Spieler die Rolle, schließt sich das Fenster bei allen anderen mit einem Hinweis.
- **Basiszauber leichter:** Für die zwei eigenen Zauber des Magiers genügt eine ungenauere Rune (Schwelle 0,66 statt
  0,80) und ein kürzeres Innehalten (0,07 s). Kurzes Antippen des Abzugs ohne Zeichnen wirkt sofort den ersten
  Basiszauber. Gefundene Zauber verlangen weiter eine saubere Rune.
- **Bewegte Figuren:** Mitspieler sehen Kopfdrehung und -neigung sowie beide Arme (VR: echte Handpositionen, per
  Zwei-Knochen-Lösung auf die Figur übertragen; Browser: der Stabarm zeigt zum Ziel). Der Körper dreht erst nach, wenn
  der Kopf weit zur Seite schaut oder man läuft.

## 10g. Stand: Lebendiger Globus und belebter Himmel

- **Globus:** dreht sich; darüber ziehen Wolken, eine bläuliche Lufthülle leuchtet am Rand, rund 90 Lichter funkeln
  auf der Oberfläche. Drei Luftschiffe mit Laterne und zwei Drachen mit schlagenden Flügeln umkreisen ihn, dazu ein
  kleiner Mond auf geneigter Bahn.
- **Himmel über der Kuppel:** zwei Spiralgalaxien, die sich sichtbar drehen, ein Schwarzes Loch mit glühender, kreisender
  Akkretionsscheibe und Photonenring (verdeckt die Sterne dahinter), ein Gasriese mit Ringen, ein Gesteinsplanet mit
  Meeren, Wolken und eigenem Mond sowie ein kleiner Eisplanet. Alle drehen sich um sich selbst und ziehen langsam auf
  Kreisbahnen um den Zenit, sodass sie immer über dem Kuppelrand zu sehen sind.

## 11. Stand von Phase 3 (Vorschau)

**Ebenen als Module.** Jede Ebene liegt in einem eigenen Modul (`v2/js/level1.js` bis `level3.js`, Form in
`levels.js`): Layout und Kollision, sichtbare Welt, eigene Gegner und ein Ablaufskript. Die Simulation (`sim.js`)
ist ebenen-unabhängig. Ebene 2 und 3 werden erst beim Betreten geladen und gebaut.

**Ebene 2 – Die verlassene Kohlemine.** Fester Irrgarten (rund 200 m richtiger Weg, 8 Sackgassen mit Truhen,
eingestürzte Strecken, ein älterer Teil). Türstöcke, Gleise, Loren, Kohlehaufen und Grubenlampen mit blaugrünem
Schein; die Gleise weisen grob den Weg. Gegner: Skelett-Kumpel, Grubengeister (schleudern Irrlichter), Spinnen und
Ratten, zum Teil als Hinterhalt. In der Kristallhalle wartet „Morl, der Grubenwächter“ (Hieb, Sprung, Wirbel,
Schichtglocke, Steinschlag, Raserei). Sein Tod öffnet das Portal zum Höllenschlund. Wer alle Sackgassen gesehen hat,
bekommt „Kartograf“.

**Ebene 3 – Der Höllenschlund.** Kuppelhöhle über einem Lavasee mit 22 Lavafällen rundum. Vom Felsvorsprung führen
zwei Dämme über eine Insel zur großen Plattform (24 m Radius, Basaltsäulen als Deckung, Lavabecken). Gegner: Glut-
und Schwefelkobolde. Endboss „Azgoroth, Fürst des Schlunds“ (Hieb, Sprung, Glutbälle, Feueratem, Lavaeruptionen,
Meteorregen; bei 66 % und 33 % brechen Kränze aus Lava auf, in der letzten Phase bricht die Plattform auf). Nach dem Sieg
öffnen sich Bosstruhe und Heimportal.

**Nebel.** 15 Minuten nach Start der Ebene (Warnung eine Minute vorher) zieht ein Nebelring in 4 Minuten auf die
Boss-Arena zusammen. Außerhalb des Rings sieht man kaum etwas und verliert 6 Leben pro Sekunde. Fällt der Boss,
löst sich der Nebel auf. Die Holo-Karte zeigt die Zeit bis zum Nebel. Zum Testen: `?nebel=30` an die Adresse
hängen, dann kommt er nach 30 Sekunden.

**Weiterlaufen.** Nach einem Sieg bietet das Endmenü die nächste Ebene an. Zauber, Tränke und Leben (+30) bleiben,
die Münzen der geschafften Ebene sind schon gutgeschrieben. Alle drei Ebenen hintereinander ergeben „Marathon“.
Am Globus lassen sich Ebene 2 und 3 auch direkt wählen, sobald die Vorgänger-Ebene einmal geschafft ist.

**Belohnung** je Ebene: 120 / 200 / 320 Münzen mal Schwierigkeit, dazu die Münzen aus Truhen.

Bewusst noch nicht enthalten (folgt in Phase 4): Koop, Feinschliff, Ablösung der alten Version.

Bekannte Schwächen: Der Endboss nutzt das comichafte Dämonen-Modell des freien Pakets. Die Balance ist nur grob
gesetzt. Die Kobold-Farben entstehen per Canvas-Filter und sind nur in Chromium geprüft (Quest-Browser ist
Chromium). Der Nebel ist in Ebene 1 getestet, in Mine und Halle nur über dieselbe Mechanik abgedeckt.

Gemessen im Browser pro Auge: Mine 49 bis 103 Zeichenaufrufe und 32.000 bis 69.000 Dreiecke; Lavahalle 37 bis 60
Aufrufe und 66.000 bis 87.000 Dreiecke; Schloss und Ebene 1 wie zuvor.

## 12. Stand von Phase 2 (Schloss, Zauber, Erfolge)

**Schloss.** Man startet in der runden Bibliothek (Regale auf zwei Etagen, Sternenkuppel, Globus in der Mitte).
Östlich liegt der Zauberladen mit Händler, westlich das eigene Zimmer. Bedient wird über Tafeln, auf die man mit dem
Stab zeigt (Abzug wählt aus), im Browser mit der Maus.

| Station | Ort | Funktion |
|---|---|---|
| Globus | Bibliothek | Ebene und Schwierigkeit wählen, Run starten |
| Zauberladen | Ostflügel | Zauber freischalten (150) und je Zauber Fundchance, Schaden und Zauberzeit verbessern |
| Spiegel | Zimmer | Magier und Kostüm wählen, das Abbild zeigt die Wahl |
| Stabständer | Zimmer | Zauberstab (9), Anhänger (23), Leuchtspur (9) |
| Lesepult | Zimmer | zwei Startzauber aus den freigeschalteten Zaubern (gewöhnlich, mit Verbesserungen) |
| Trophäenwand | Zimmer | alle Erfolge mit Stufen, Fortschritt und nächster Belohnung |

**Zauber.** Alle 30 findbaren Zauber und 10 Basiszauber sind gebaut, jeder mit eigener Rune und Legendär-Effekt.
In Runs fallen nur Zauber, die im Laden freigeschaltet sind, mit den Chancen aus Abschnitt 5. Ohne
freigeschaltete Zauber geben Altar und Truhen stattdessen mehr Münzen.

**Erfolge.** 35 Einträge mit zusammen 101 Stufen (`v2/js/progress.js`). Stufen ohne Gegenstand geben Münzen
(100 × Stufe). Die Koop-Erfolge (Lebensretter, Gefährten) sind angelegt, aber erst mit Phase 4 erreichbar.

**Schwierigkeit.** Leicht, Mittel, Schwer, Experte wirken auf Gegner-Leben, Schaden, Gruppengröße, Münzen und die
Chance auf seltene Beute (Tabelle in Abschnitt 8).

**Spielstand.** Liegt im Browser des Geräts (`localStorage`), nicht online. Ein Stand von Phase 1 wird übernommen.

Auf dem Gerät zu prüfen: Lage der Armschiene am linken Handrücken (`BRACER_POSE` in `v2/js/rig.js`), Haltung des
Stabs, Bildrate je Grafikstufe, Griffweiten beim Trank, Lesbarkeit und Höhe der Tafeln im Schloss.

Gemessen im Browser pro Auge: Schloss 27 bis 66 Zeichenaufrufe und 105.000 bis 150.000 Dreiecke; Ebene 1 wie in
Phase 1 (115 bis 218 Aufrufe, 200.000 bis 305.000 übergebene Dreiecke).

## 10h. RuneFX – animierte Zauber-Modelle

Alle 50 Zauber haben ein eigenes Modell mit Animationen (`v2/assets/spells/<id>/<id>.glb`, Clips `cast, flight, area, beam, impact`).
`v2/js/rune-player.js` lädt und spielt die Clips ab (Pool, Mixer), `v2/js/rune-bridge.js` übersetzt die Ereignisse der Simulation
(Geschosse, Zonen, `bolt/zap`, `ray/cone`, Buffs, `nova/bloom`, Einschläge, Fluch, Schattenschritt) in diese Clips.
`view.js` fragt zuerst die Brücke (`this.runeFX`); fehlt ein Modell oder ist ein Ereignis unbekannt, greift die bisherige
Darstellung aus `spellfx.js` als Rückfall. Beim Start einer Ebene werden alle Modelle vorgeladen (`view.runeFX.ready` liefert
fehlgeschlagene IDs). Einzelheiten: `docs/RUNEFX_EINBAU.md`, Clip-Tabelle: `docs/RUNEFX_CLIPS.md`.

## 10i. Browser-Steuerung mit Maus (nur Browser, VR unverändert)

Ein Klick ins Bild fängt den Mauszeiger (Pointer Lock). Dann dreht die Maus die Kamera wie in einem Ego-Spiel, gezielt
wird über das Fadenkreuz in der Bildmitte; der Stab zeigt auf den Punkt am Boden unter dem Fadenkreuz (höchstens 40 m),
und dorthin fliegen die Zauber. Linke Maustaste halten zeichnet die Rune: solange gezeichnet wird, steht die Kamera still
und die Mausbewegung zeichnet; ist die Rune eingerastet, zielt die Maus wieder, Loslassen wirkt. Kurz klicken oder rechte
Maustaste wirkt den ersten Basiszauber, 1–6 den Zauber im jeweiligen Platz. Öffnet sich ein Menü oder die Einstellungen,
wird der Zeiger freigegeben (normal klicken); ein Klick danach fängt ihn wieder. Esc gibt den Zeiger frei und öffnet die
Pause. Einstellungen → Steuerung zeigt im Browser Mausempfindlichkeit und „Maus umkehren“ statt Drehen/Vibration.
Lehnt der Browser den Pointer Lock dreimal in Folge ab, gilt die alte Steuerung (Zeiger zielt, rechte Taste ziehen dreht).

## 10j. Windhain (Ebene 1) und Erzlicht (Ebene 2) – neue Modellpakete

Beide Ebenen sind mit den neuen Paketen neu eingekleidet; die Karten werden weiter aus dem Seed gewürfelt.

**Ebene 1 – Windhain** (`v2/assets/windhain.glb`, Zuordnung in `v2/js/windhain.js`): neue Häuser (Sonnenhof, Kräuterhaus,
Jagdhütte), Bäume, Büsche, Gräser, Blumen, Felsen, Zaun, Laternen, Rohrkolben am Teich; alles hängt am Wind-Shader des
Spiels. Zusätzlich würfelt `layout1.js` (eigener Würfel aus dem Seed, mit Kollision): einen **Ziehbrunnen** auf dem
Dorfplatz, zwei bis vier **Sonnenmale** mit Blumenkranz als Landmarken, **Wegweiser** an Kreuzung, Start und Gabelungen
und rund zwei Dutzend **Wurzelstöcke** im Wald samt Holzschlag an der Jagdhütte.

**Ebene 2 – Erzlicht** (`v2/assets/erzlicht.glb`): alle Bausteine der Mine (Fels, Gleise, Loren, Lampen, Ausbau, Kisten mit
Fundstücken, Wegweiser, Sperren) kommen aus dem neuen Paket; Ketten und Lampen pendeln, Leuchtfarben pulsieren. Zusätzlich
stellt `layout2.js` (ohne zu würfeln, mit Kollision): den **Schachtkorb** in der Eingangshalle, die **Dampfwinde** an einer
freien Wand der Verladestation, den **Felsbohrer** an der Abbaufront der Flözkammer, zwei **Amethystdrusen** vor
**Schieferwänden** in der Wächterhalle und **Schmelzfeuer** in Eingangshalle und Lagerkammer. Dampfwinde, Bohrer, Druse und
Feuerkorb stehen als eigene Objekte mit ihrem Idle-Clip in der Welt (`v2/assets/erzlicht/EL_*.glb`, `loadErzLive` in
`world2.js`): Schwungrad und Bohrkopf drehen sich, der Kern der Druse schwebt, die Flammen züngeln und sprühen Funken.

Die Gerüste der Kartengeneratoren (Orte, Wege, Irrgarten, Gegner, Fallen, Beute) sind dieselben wie zuvor.
Einzelheiten der Pakete: `docs/WINDHAIN.md`, `docs/ERZLICHT.md`.

## 10k. Mehr Füllung: Bauten, Gruppen und Landstriche

Beide Generatoren verteilen jetzt feste Zusammenstellungen von Bausteinen („Gruppen“) aus dem Seed. Jede Gruppe ist eine
kleine Szene aus vorhandenen Modellen; massive Teile bekommen Kollision, Wege und Gefahren bleiben frei.

**Ebene 1** (`layout1.js`, Tabelle `SETS`): 13 bis 18 Gruppen je Karte aus elf Arten – Rastplatz, Wanderhändler,
Brunnenrast und Wegschrein (am Weg, zum Weg gedreht), Holzfällerlager und Hexenring (im Wald), Jägerlager, Säulenruine,
Koppel mit wildem Weizen, Kirschgarten und Steingarten (offenes Land). Dazu 16 **Landstriche** je Karte mit eigenem
Bewuchs: Mohnwiese, Flachsfeld, Sternwiese, Heide, Kleegrund, Hochgras, im Wald Farn- und Pilzgrund.

**Ebene 2** (`layout2.js`, Tabelle `GROUPS`): Die Mine ist in sechs **Reviere** geteilt (Kristallgang, Pilzgrund,
Tropfsteinstrecke, Kohlerevier, Vorratsstrecke, Kumpelschrein); im alten Teil liegen Gebeine und Einstürze. Je Strecke
stehen ein bis zwei Gruppen am Stoß, meist passend zum Revier, dazu bis zu drei Rastplätze mit Schmelzfeuer.
Gleise, Fallen, Schluchten und Kammern bleiben frei.

## 10l. Fallen in Ebene 1

- **Fangeisen** (11 bis 14 je Karte): im Wald, an Jäger- und Holzfällerlagern und neben den Hinterhalten. Wer hineintritt,
  nimmt Schaden und ist drei Sekunden gebremst; jedes Eisen schnappt nur einmal zu. Sie liegen sichtbar im Gras.
- **Giftsporen** in den Hexenringen: Wer in den Pilzkreis tritt, wirbelt für vier Sekunden eine Giftwolke auf
  (Schaden pro Sekunde, solange man darin steht); nach 16 Sekunden ist der Ring wieder scharf.

Ausgelöst wird beides vom Spielleiter in `level1.js` (im Koop beim Host), die Lage kommt aus dem Seed (`layout1.js`).

## 10m. Sprachchat in der Nähe

`v2/js/voice.js`. Beim Erstellen oder Betreten einer Lobby fragt der Browser nach dem Mikrofon (ohne Freigabe hört man nur zu).
Der Host verteilt die Kennungen aller Teilnehmer (`vp`), danach ruft jeder jeden direkt an (WebRTC über dieselbe
PeerJS-Verbindung, der höhere Spielerplatz ruft den niedrigeren). Lautstärke je Stimme: bis 3 m voll, dann fällt sie bis
32 m auf null; die Richtung kommt als Links-Rechts-Verteilung dazu. Wer in einer anderen Welt steht (Schloss / Ebene), ist
nicht zu hören; im Hauptmenü hört man alle normal laut.
**Einstellungen → Stimmen:** Sprachchat „sprechen / nur hören / aus“, Regler für alle Stimmen und ein eigener Regler je
Mitspieler (wird im Browser gespeichert, je Spielerplatz).

## 10n. Holo-Karte

(Bedienung gilt weiter; Aussehen siehe „Weltenkarte und Runenkodex“ am Ende.)

`v2/js/holomap.js`. **Rechten Stick drücken** (Browser: Taste K) blendet vor dem Spieler eine holografische 3D-Karte der
gerade gespielten Ebene ein und wieder aus. Die Karte ist wie die echte Welt ausgerichtet, zeigt das begehbare Gelände als
leuchtendes Gitter (Hügel überhöht, in der Mine die Stollen, in der Lavahalle die Dämme), in Ebene 1 dazu Wege, Häuser und
Türme, das Ziel als violetten Punkt, dich als weißen Pfeil, Mitspieler als blaue Punkte und **jede noch ungeöffnete Truhe
als goldenen Punkt**; geöffnete Truhen verschwinden. Am linken Controller ist keine Taste mehr frei (Abzug: Handanzeige,
Griff: Trank, X: Menü, Y: Skilltree, Stick: Sprint), deshalb liegt die Karte auf dem rechten Stick.

## 10o. Basiszauber: nur noch Strich oder Winkel

Alle 20 Basiszauber haben jetzt eine Rune aus einem oder zwei Strichen. Der Angriffszauber jedes Magiers ist ein gerader
Strich (senkrecht, waagerecht, schräg hoch oder schräg runter; beim Schattenmagier ein Keil), der zweite Basiszauber ein
Winkel (Dach, Winkel, Keil, Gamma oder Sieben). T, Sigma, Stufe, M, Pfeil, Fisch, Blitz, Fünf, Ypsilon, Drei und das
Schild-Dreieck sind als Basisrunen entfallen. Weil ein Magier nur seine eigenen zwei Basiszauber trägt, dürfen sich
verschiedene Magier dieselbe Rune teilen; gegenüber den 30 findbaren Zaubern bleibt jede Rune eindeutig.
Kurzes Antippen des Abzugs löst keinen Zauber mehr aus – gezaubert wird nur mit gezeichneter Rune
(Browser: rechte Maustaste und 1–6 wirken weiterhin direkt).

## 10p. Hauptmenü und Mehrspieler-Fenster

Das Hauptmenü hat drei Kacheln (In VR spielen, Im Browser spielen, Mehrspieler), die Steuerung steckt in einem
aufklappbaren Kasten. Im Hintergrund kreist die Kamera über dem Weiler der Windhain-Wiese (neue Häuser, Brunnen, Wegweiser).

**Mehrspieler-Fenster** (`#mpwin`): Liste der öffentlichen Lobbys mit „Beitreten“, privater Beitritt per Code, eigene Lobby
öffentlich oder privat erstellen, Lobby verlassen. Die Kachel auf der Startseite zeigt den aktuellen Stand.

**Verzeichnis ohne Server** (`v2/js/lobbydir.js`): Eine feste PeerJS-Kennung ist der Treffpunkt. Der erste Host einer
öffentlichen Lobby übernimmt sie und führt die Liste; weitere Hosts melden sich dort alle 15 Sekunden (Name „Lobby von
<Magier>“, Code, Spielerzahl, Ort). Geht der Listenführer, übernimmt der nächste Host. Einträge verfallen nach 45 Sekunden.
Wer das Fenster öffnet, fragt die Liste einmal ab. Private Lobbys erscheinen nie in der Liste.

## 10q. Hitboxen, freie Eingänge, Befreiung, Mikrofonwahl

- **Hitboxen (Ebene 1):** Längliche Dinge (Wagen, Bank, Marktstand, Handkarren, Brunnen, Fasslager, Waffenständer, Statue)
  haben eine Kapsel entlang ihrer Achse statt eines Kreises (Tabelle `LONG` in `layout1.js`). Zäune sperren nur noch dort,
  wo ein Zaunfeld steht; Lücken sind begehbar.
- **Eingänge:** Vor jeder Haustür und Turmtür bleibt eine Gasse (3,2 m breit, 5 m tief) frei: Dinge, Felsen, Büsche,
  Bäume, Laternen, Zaunfelder und Fallen darin werden samt Kollision entfernt.
- **Sprung:** rund 0,95 m hoch (vorher 0,74 m).
- **Befreiung:** Wer laufen will, 1,2 Sekunden lang keine 35 cm vorankommt und ringsum eingeschlossen ist, wird automatisch
  auf den nächsten freien Platz gesetzt (`rig.unstuck`). Zusätzlich im Pausenmenü: „Ich stecke fest – befreien“.
- **Mikrofon:** Einstellungen → Stimmen → Mikrofon: mit ‹ › durch die Geräte blättern, ein Pegelbalken zeigt, ob Ton ankommt.
  Der Wechsel tauscht die Tonspur in den laufenden Gesprächen; die Wahl wird gespeichert.

## 10r. Sternhof – neue Modelle im Magierschloss

`v2/assets/sternhof.glb` (25 Modelle). Im Schloss ersetzen sie 21 bisherige Modelle (Lesetische, Stühle, Sessel, Theke,
runder Tisch, Bank, Pult, Atlas, Bücherstapel, Brief, Tränke, Kessel, Kelch, Käfig, Postament, Kronleuchter, Pflanzen) und
den bisher im Code erzeugten Globus: Der **Weltenkompass** trägt eine eigene Weltkarte mit Wappen für die drei Ebenen,
die Ebenenwahl dreht ihn. Neu dazu: **Armillarsphäre** am Fernrohr auf der Empore, **Tintenfeder** und **Sternenuhr** auf
dem Schreibtisch im eigenen Zimmer. Pflanzen, Himmelsringe, Sanduhr, Irrlicht und Kesselfunken bewegen sich.
Einzelheiten: `docs/STERNHOF.md`.

**Prüfung der anderen Pakete:** Über je 12 Seeds gezählt werden in Ebene 1 alle 36 Windhain-Modelle und in Ebene 2 alle
48 Erzlicht-Modelle tatsächlich platziert; es gibt kein ungenutztes Modell.

## 10s. Glutkrone – neue Modelle im Höllenschlund (Ebene 3)

`v2/assets/glutkrone.glb` (36 Modelle, 7 vereinfachte Varianten). Ersetzt: Ankunftsbogen (Tor der Verbannung), Ausgang
(Jadepforte), alle zehn Fackeln, Schädel, Quader und Urne, die sieben Deckungsgruppen, Randsteine und Deckenzapfen.
Neu: Drachenbogen über dem südlichen Damm mit zwei Bannern, Drachenköpfe an den zwölf großen Lavafällen, Azgoroths Thron
und zwei Lavabastionen hinter der Arena, Sonnenfesseln an Ketten, Seelenlaternen, Schollen und Glutfontänen im See, Funde
der verlorenen Expedition und die Drachenschmiede als Kulisse auf einem Felssims. Bewegliche Teile laufen über einen
gemeinsamen Shader und reagieren auf die Hitze der Bossphasen. Layout, Kollision, Gegner und Bosskampf sind unverändert.
Alle 36 Modelle werden im Weltmodul verwendet. Einzelheiten: `docs/GLUTKRONE.md`.

## 10t. Holo-Karte, zweite Fassung

`v2/js/holomap.js` neu geschrieben. Die Karte **bleibt vor dem Spieler** (weich nachgeführt, auf Bauchhöhe, nicht mitgedreht:
Norden bleibt Norden) und hat eine eigene Tiefe, sodass die Welt sie nie verdeckt.
- **Gelände:** Relief mit eigenem Shader (Höhe färbt von Tiefblau nach Türkis), Gitter, Höhenlinien, Radarpuls vom Spieler aus.
- **Ebene 1:** Häuser mit Satteldach, Wachtürme mit Kegeldach, Turmruine, Ruinen, Dungeon-Tor, Lager des Riesen (roter Ring),
  Steinkreis, Schrein, Brunnen, Sonnenmale, die gewürfelten Bauten, Teich, Feld, Wege als helle Bänder, jeder Baum als Kegel.
- **Ebene 2:** Stollen als leuchtender Boden, Schluchten rot, Gleise, Kammern mit Eckpfosten, Wächterhalle mit Säulen, Eingangstor.
- **Ebene 3:** Dämme und Plattform über dem Lavasee, Deckungsfelsen, Glutbecken, Bossplatz.
- **Marker (deckend, immer obenauf):** du = Magenta-Pfeil mit Lichtsäule und Pulsring, Mitspieler = Hellgrün,
  ungeöffnete Truhen = Gold mit Ring und Säule, Ziel = weißer Kristall.
- **Animation:** Die Karte baut sich beim Öffnen von der Mitte her auf und die Bauten wachsen hoch, beim Schließen fällt sie
  zusammen; Abtastring am Rahmen mit Nordpfeil, pulsierende Truhen, drehender Zielkristall.

## 10u. Sternensiegel – neue Oberflächen

Gemeinsamer Ordner `sternensiegel/` im Stamm (für V1 und V2): `atelier.js` (Rahmen, Farben, Schrift, Siegel und 33 Zeichen
für die Canvas-Tafeln), `control.js` (Knöpfe, Runenmedaillons, Roben, Balken, Hinweise), `combat.js` (Gegnerleisten,
Zeiger), `skin.css` (HTML-Ansichten), `Nacht.webp` (Titelmotiv), `zeichen/*.svg`.
Neu gestaltet: Startseite mit Titelbild, Ladeanzeige, Mehrspieler-Fenster, Löschdialog, Pause, Fadenkreuz; Einstellungen
(Ton, Stimmen, Grafik, Steuerung); alle Stationen im Schloss (Zauberladen, Skin-Laden und Spiegel, Weltenglobus,
Stabständer, Lesepult, Trophäenwand); im Abenteuer Armschiene, Zauberliste, Schriftrollen, Menüs, Ansagen, Gegner- und
Bossleisten, Trefferzahlen, Wegweiser. Die großen Tafeln rechnen weiter mit 1024 × 768 Einheiten und zeichnen mit
1536 × 1152 Pixeln (`window.RUNEN_UI_SCALE` ändert das). Einzelheiten: `docs/STERNENSIEGEL.md`.
Die 380 PNG-Exporte und die Vorschau-Galerie des Pakets lädt das Spiel nicht; sie liegen nicht im Repository.

## 10v. Stimmungen (Kartenvarianten) und neue Fallen

**Varianten** (`v2/js/variant.js`): Der Seed wählt je Run eine Stimmung, für alle Spieler gleich; Testschalter `?var=`.
- Ebene 1 (`mood1.js`): **Sommertag**, **Mondnacht** (Sternenhimmel wie im Schloss, Kerzen an Türen, Wegen, Türmen und
  Steinkreis, Leuchtpilze, selbstleuchtende Lichtpfützen auf dem Boden, ein Vorrat von Punktlichtern wandert zu den Lichtquellen
  nahe beim Spieler, Glühwürmchen), **Herbstabend** (Sonnenuntergangshimmel, Herbstlaub über den gemeinsamen Laub-Shader
  `FOLIAGE` in `assets.js`, fallende Blätter), **Gewitter** (ziehende Wolken, Regen als Striche im Shader, Blitze mit Donner,
  stärkerer Wind).
- Ebene 2 (`layout2.js`/`world2.js`): **Alte Förderstrecke** (bisher), **Glutschacht** (glühende Lampen, Lava in den
  Schluchten, Glutadern, Funkenflug), **Verfallene Stollen** (Ausbau überall wie im alten Teil, ausgefallene und flackernde
  Lampen, Staub), **Nebelgrube** (dichter heller Nebel, weniger Lampen, Schwaden über der Sohle).

**Neue Fallen** – Ebene 1: Fangeisen liegen jetzt offen und schnappen sichtbar zu; **Pfeilfallen** (Trittplatte im Weg, Säule
mit Schießscharte schießt drei Pfeile auf den Auslöser, nach 7 s wieder scharf); **Wespennester** (fallen herunter, der Schwarm
greift an); **Sumpflöcher** am Teich (bremsen, ziehen etwas Leben). Ebene 2: **Pendelbeile** quer durch Strecken (Takt nach der
Uhr, damit alle Geräte dasselbe sehen); **lose Tropfsteine** (knacken, rieseln, stürzen herab). Gegner trifft es genauso.

## 10w. Ebene 3: Spawnraum und Gänge

Man startet jetzt in einem **Spawnraum** südlich der Halle (Ankunftsportal an der Südwand, zwei Feuerbecken, Banner, Funde)
und läuft durch **verwinkelte Gänge** (drei Knicke, Fackeln an den Wänden, zwei kleine Gegnergruppen) bis auf den Vorsprung in
der Lavahalle. Die Gänge sind Teil der begehbaren Fläche (`layout3.js`: `room`, `gang`, `CHW`), Wände und Decke entstehen aus
Felsblöcken am Rand der begehbaren Zellen; die Hallenwand hat an der Mündung einen Durchbruch, Felsnasen rahmen ihn.

## 10x. Bildeffekte (Einstellungen → Effekte)

`v2/js/post.js`. **Browser:** Das Bild wird wie gewohnt gezeichnet (mit dem MSAA des Browsers), dann als Textur durch eine
Effektkette geschickt: **Leuchten** (Bloom), **Linsenreflexe** der Sonne (Halo, Strahlen, Geisterbilder, Ring – nur wenn die
Sonne im Bild ist), **Farbgebung** (Kontrast, Sättigung, Vignette, feines Filmkorn) und zusätzliche **Kantenglättung**
(„voll“: SMAA, „leicht“: FXAA). **VR (Quest 3):** keine Vollbild-Durchgänge (kosten in Stereo doppelt und heben das MSAA der
Brille auf); dort wirken **Farbstil** (Tonwertkurve Film/ACES, Weich/AgX, Natürlich/Neutral), **Helligkeit**, das 4× MSAA
der Brille und Foveated Rendering. Dazu: Sonnenblendung an/aus und gedämpfte Blitze beim Gewitter (Lichtempfindlichkeit).

**Mehr Unterschied zwischen den Varianten:** Glutschacht mit fließenden Lavarinnen am Stoß (verbrennen) und glühenden
Bodenrissen; Verfallene Stollen mit Geröllhalden, quer liegenden Balken, umgekippten Loren, Gerippen und Spinnweben überall;
Nebelgrube mit schwebenden Irrlichtern, Wasser auf der Sohle, Leuchtpilz-Nestern und Kerzen an Grabstellen. Ebene 1:
Herbstabend mit Laub auf dem Boden, Apfelkisten und Fässern an den Häusern, Vogelscheuchen mit Garben und mehr Pilzen;
Gewitter mit Pfützen auf den Wegen und zwei vom Blitz getroffenen, brennenden Bäumen; Mondnacht mit Irrlichtern im Wald,
leuchtenden Sonnenmalen und Mondschein über dem Teich.

## 10y. Gemütlicher: warmes Licht in allen Varianten

**Ebene 1** (`v2/js/cozy1.js`, Werte je Stimmung in `COZY`): Die Fensterscheiben der Häuser sind im Modell warmgelb –
abends, nachts und im Gewitter **leuchten sie selbst** (nur nach außen, von drinnen nicht), mit Lichthof davor (wichtig in
VR ohne Bloom) und einem warmen Lichtfleck auf dem Boden. Im Haus, vor dem man steht, brennt ein warmes Licht. **Rauch** steigt
aus den Schornsteinen, unter einem Fenster neben der Tür steht eine **Bank** (mit Blumen daneben), unter dem anderen ein
Blumenbeet, an manchen Häusern hängt eine **Wäscheleine** mit Tüchern, die im Wind schaukeln. Am Tag flattern
**Schmetterlinge** über den Blumen, im Herbst liegen **Kürbisse** an den Türen, auf dem Feld und am Weg. Laternen und Fackeln
werfen am Abend und im Gewitter **Lichtpfützen** auf die Wege (wie nachts). Der **Teich** hat je Stimmung eigene Farben
(nachts dunkel, im Herbst Sonnenuntergang, im Gewitter mit Regenringen). Sommertag: wärmeres Sonnenlicht, cremiger Horizont,
ein Hauch Spätsommer im Laub. Herbsthimmel goldener statt pink, Glühwürmchen nachts wärmer und am Herbstabend auch.
Bank und Hausecke bilden einen geschlossenen Block (Kollision bündig mit der Wand), damit man nirgends in einer Kerbe hängen
bleibt; die Sachen an der Jägerhütte stehen jetzt mit genug Abstand zur Wand.

**Ebene 2:** Alle Grubenlampen brennen mit **warmem Öllicht** (grün nur an alten Strecken), die Lichtinseln sind größer, der
Fels ist wärmer getönt, Nebel und Grundlicht sind dunkles Braun statt kaltes Blau, Staub in der Luft leuchtet warm. In den
**Verfallenen Stollen** fällt Tageslicht durch Risse in der Firste (weiche Lichtkegel mit Staub, warmer Fleck darunter); in der
**Nebelgrube** leuchten warme Lampen mit großem Lichthof durch den Dunst. Welche Lampe hängt, richtet sich nach
ihrem wirklichen Schein (`glas()` in `world3.js`): grünes Glas nur, wo es grün leuchtet, eine Kristalllampe bei kühlem Licht wie über
der Dampfwinde. In der Nebelgrube fliegen die Irrlichter als kleine Flammen, und wo Bohlen brechen, spritzen Holzsplitter.

## 10z. Drei Spielstände, Spielername, nur noch Version 2

**Hauptmenü:** erst der **Name** (gilt für alle Spielstände; steht im Mehrspieler über der eigenen Figur und an der eigenen
Lobby), dann einer von **drei Spielständen**, dann wie gewohnt VR, Browser oder Mehrspieler. Jeder Spielstand hat eigene
Münzen, Zauber, Skins, Ausrüstung, Erfolge und Statistik; Einstellungen, Lautstärken und Grafikstufe gelten für alle.
Plätze lassen sich umbenennen (z. B. „Mit Freunden“) und einzeln löschen. Der bisherige Fortschritt liegt in Spielstand 1
(gleicher Speicherschlüssel), der zuletzt gewählte Platz ist beim nächsten Start markiert. Kennt das Spiel den Namen schon,
beginnt das Menü direkt bei der Spielstand-Auswahl. In einer Lobby lässt sich der Spielstand nicht wechseln.

**Version 1 entfernt:** Die alte Fassung (Start-`index.html` und `js/` im Hauptordner) ist gelöscht. Die Startadresse leitet
auf `/v2/` weiter, damit Lesezeichen und die geteilten Oberflächen-Dateien in `sternensiegel/` unverändert bleiben.

## 11. Ebene 3: Das Frostschloss (neu), der Höllenschlund wird Ebene 4

Vorlage: das Bild des Projektinhabers (weiß-blaues Märchenschloss mit vielen Spitztürmen, Freitreppe mit Balustraden und
goldenen Kandelabern, verschneite Bäume), Stimmung angelehnt an Gletscher- und Eislandschaften (Eisnadeln, leuchtende
Kristalle, Polarlicht). Stil wie die anderen Ebenen: niedrige Polygonzahl, kräftige Formen, warme Lichter gegen kalten Schnee.

**Karte (zufällig je Seed, `layout3.js`):** Gletschertal mit Bergkette rundum. Start im Süden, das Schloss im Norden auf
einem Plateau mit Freitreppe. Ein zugefrorener See (mit dünnem Eis, das bricht), eine Gletscherspalte quer durchs Tal mit
Eisbrücken an den Wegen, Wälder als Flecken, Felsen, Eisnadeln. Sechs von acht Orten werden gewürfelt und verteilt:
Eishöhle (Tunnel aus Eis, Kristalle, fallende Eiszapfen, Truhe), Kristallgarten, verschneite Wachtruine, verlassenes
Expeditionslager (Zelte, Lagerfeuer wärmt und heilt), heiße Quellen (heilen), Eisgeysire (Frostsäulen), Gerippe eines
Frostriesen, Steinkreis. Drei **Frostsiegel** weit verteilt, Wege von der Hauptstraße zu Siegeln und Orten, Laternen am Weg.

**Ablauf (`level3.js`):** Wer in den Runenkreis eines Siegels tritt, startet eine Prüfung: der Kreis füllt sich in rund
20 Sekunden, solange jemand darin steht (leert sich langsam, wenn niemand drin ist), dabei kommen drei Wellen Gegner. Ein
gebrochenes Siegel wirft eine Lichtsäule und lässt eine Rune am Schlosstor aufleuchten. Nach dem dritten zerspringt die
Eissperre im Tor. Im Hof erscheint **Hrimgar, der Frostkoloss**: Hieb mit den Eisfäusten, Eisspieße unter den Spielern
(blaue Ringe), Splitterfächer, Frostatem (Kegel, bremst stark), Sprung mit Eisspießen; dazu der
Eissturm (herabstürzende Eiszapfen). Danach Truhe am Thron und Portal in der Hofmitte.
Gegner: Frostwolf, Schneegeist, Frostlaterne (Eissplitter, bremsen), Frostritter, Eisskorpion, Frostriese (Elite am dritten
Siegel, stampft Eisspieße), Polarfüchse und Hirsche als Tiere. Hinterhalte brechen aus dem Schnee, Rudel streifen umher.

**Vier Stimmungen:** Frosttag (blauer Himmel, Sonne, Diamantstaub in der Luft, glitzernder Schnee), Polarnacht
(Sternenhimmel, Mond, wehendes Polarlicht, warm leuchtende Fenster und Laternen), Schneesturm (dichter Schnee in Böen,
kaum Sicht, Laternen als Orientierung), Sonnenfinsternis (schwarze Sonne mit Korona, Sterne am Tag, violettes Zwielicht,
stark leuchtende Kristalle).

**Lava als Ebene 4:** Der Höllenschlund ist jetzt Ebene 4 (Freischaltung über „Frostbrecher“ Stufe 1). Neuer Erfolg
„Frostbrecher“ (Ebene 3), „Höllenbezwinger“ zählt Ebene 4, „Marathon“ verlangt alle 4 Ebenen, „Trankverächter“ gilt
für Ebene 4. Alte Spielstände ziehen beim Laden automatisch um (Siege, Bestzeiten und „ohne Schaden“ der Lavahalle
wandern von 3 auf 4). Musik: zwei eigene Stücke für das Tal, eines für den Boss.

**Frost-Shader (`assets.js`):** ein gemeinsamer Wert FROST legt Schnee auf alle Oberseiten, tönt Farben kühl und macht
aus Glut eisblaues Leuchten. Er wirkt in den Pflanzen-, Detailstufen- und Frost-Materialien; nur die Eis-Ebene setzt ihn.

## 11a. Raureif – das Frostschloss aus eigenen Bausteinen

Das Frost-Paket „Raureif“ des Projektinhabers ersetzt alle Modelle der Eis-Ebene. **Welt:** Ringmauer aus 14 Stücken mit
Mauer- und Spitztürmen im Wechsel und Erkertürmchen, Torbau (3,6 m Durchgang) mit Eissperre, Rosette, Bannern, Kronleuchter
und schwebendem Torschlüssel (zerspringt, wenn das Tor aufgeht), Bergfried aus sieben Türmen, drei Läufe der Prunktreppe mit
schräg mitlaufendem Geländer, Brüstung ringsum, goldene Kandelaber, Brunnen und Statuen auf dem Plateau. Im Hof: Säulen als
Deckung, Mosaikplatten, Thron mit Kerzen, Statuen, Schatzhaufen, Lesepult, Eisspiegel, Runenräder, Frostfackeln und Wappen,
in der Mitte das pochende **Herz des Frostschlosses** – nach dem Sieg zerspringt es, an seiner Stelle öffnet sich das Portal.
Im Tal: Frostwald (Tannen, Birken, kahle Bäume, Märchenbäume am Schlossweg), Büsche, Farne, Frostbeeren, Schneegras,
Leuchtpilze, Eisblumen, Felsen, Gletscherfelsen, Eisnadeln, Gletscherwände, Eisbögen über dem Weg, Laternen, Wegweiser,
Steinmänner, Trittsteine, gewölbte Eisbrücken (begehbar), Eisschollen, Schilf, Eisangel und Dünneis auf dem See. Die Orte
bestehen aus Höhlenmaul mit Tropfeis und eingefrorenem Abenteurer, Kristallstöcken mit schwebendem Kristall, Spitzbogen,
Säulentrümmern, Gräbern und Sarkophag, Fellzelten, Lagerfeuer, Kochtopf, Schlitten, Glocke, dampfenden Quellen, Geysiren
(Fontäne im Takt des Spiels), Riesenrippen und -schädel, Mammutschädel, Runensteinen, Runenkreis, Altar. Truhen sind die
Raureif-Truhe mit aufklappendem Deckel. Alle bewegten Teile laufen über einen Shader (`rfmove.js`), Werte aus den Idle-Clips.

**Gegner und Boss:** die acht Raureif-Figuren mit allen ihren Bewegungen – Frostwolf heult im Stand und beißt am Ende des
Sprungs, Frostritter haut senkrecht oder im Rundhieb und blockt manchmal, Schneegeist lädt einen Frosthauch auf, Eisskorpion
spuckt Eisdornen und springt zwickend an, Frostriese brüllt (bei halber Kraft mit zwei Wölfen), schlägt mit der Keule,
stampft eine Schockwelle und wirft Eisbrocken. Hrimgar hat sieben Angriffe: Hieb (Rundschlag), Sprung (Krater),
Kristallsalve, Ruf (Eisdornen unter den Spielern, in Phase 3 Zapfenregen), Frostatem, Bodenstoß (Dornenlinie) und den
Phasenwechsel mit Frostnova; ab Phase 3 tobt ein Eissturm um ihn. Jeder Angriff spielt seinen RuneFX-Effekt (Aufladen,
Flug, Fläche, Einschlag); Warnkreise sind der Bannkreis. Effekte direkt vor den Augen werden abgerückt und verkleinert.

**Stimmungen:** bei Nacht, Sturm und Finsternis leuchten die Schlossfenster warm (Finsternis: violett) mit Lichtschein,
die Laternen am Weg in Lampenfarbe; am Frosttag bleibt das Schloss eisblau.

## 11b. Zehn neue Zauberstäbe

Die Stabwerkstatt des Projektinhabers bringt zehn Stäbe, alle am Stabständer wählbar und je über einen passenden Erfolg
freigeschaltet: Eisbruch (Frostbrecher 1), Feuerschwinge (Höllenbezwinger 1), Donnerkeil (Meister: Sturm 1), Jadekobra
(Meister: Natur 1), Nachtwache (Meister: Schatten 1), Mondweber (Nebelläufer), Kirschklang (Wiesenwanderer 2), Rosenhain
(Schatzsucher 1), Flutkrone (Wettlauf 1), Sonnenwerk (Goldrausch 2). Jeder Stab leuchtet in seiner eigenen Farbe.

## 11c. Waldpfoten – lebendige Kulissentiere

Reh, Hirsch, Fuchs und Frosch der Ebene 1 haben neue Modelle (Aufmerken, Ohrenspiel, Galopp, Grasen; der Frosch kriecht
langsam und springt auf der Flucht). Dazu zwölf friedliche Tiere, die nur zur Kulisse gehören (jeder Spieler sieht sie bei
sich, die Simulation kennt sie nicht, `fauna.js`): im Grasland laufen Marienkäfer an den Blumen, Bläulinge flattern von Blüte
zu Blüte und rasten zwischendurch, Schwalben kreisen über Weiler und Hof (bei Gewitter tiefer), nachts und am Herbstabend
schweben leuchtende Glühwürmchen am Teich. In der Mine huschen Grubenmäuse um Kisten und Fässer, Kupferratten schnuppern am
Stollenrand, Geodenschnecken kriechen an den Erzadern, Laternenasseln laufen in Reihen an den Türstöcken. Im Höllenschlund
kreisen Feuerfalter über den Lavabecken, Glutmolche rasten an ihrem Rand, Basaltkrabben laufen seitwärts über Inseln und
um die Basaltsäulen, Aschensegler kreisen hoch über der Plattform. Wer zu nahe kommt, vor dem fliehen die Läufer; explodiert
etwas neben ihnen, spielen sie ihren Besiegt-Clip (Flieger stürzen) und kommen später wieder. Plätze würfelt der Seed.

## 12. Neue Reihenfolge und die versunkene Wüste (Ebene 4)

**Reihenfolge:** 1 Offenes Grasland → 2 Das Frostschloss → 3 Die verlassene Kohlemine → 4 Die versunkene Wüste →
5 Der Höllenschlund (Endboss). Die Ebenen hängen als Reise zusammen: Hinter dem Portaltor des Graslands wirbelt ein
Eisportal (im Frostschloss steht man vor dem Raureif-Portal), in der aufgebrochenen Wand des Schlosshofs, also mitten in der
Kampfarena, steckt ein alter, mit Brettern und Eis verschlossener Mineneingang – er bricht auf, wenn Hrimgar fällt, und führt in die Mine. Nach dem Grubenwächter lodert in der
Wächterhalle ein rot-orange glühender Durchgang auf (in der Wüste kommt man durch denselben roten Bogen an). In der großen
Pyramide bricht nach dem Boss der Boden ein: Wer hineinspringt, fällt durch das rote Portal in den Höllenschlund.
Freischaltung: Ebene 2 nach dem Grasland, 3 nach dem Frostschloss, 4 nach der Mine, 5 nach der Wüste. Neuer Erfolg
„Grabräuber“ (Ebene 4), Marathon über alle 5 Ebenen, Trankverächter gilt für Ebene 5. Alte Spielstände ziehen beim Laden um
(Siege, Bestzeiten, Marken ohne Schaden und „ohne Heiltrank“: Mine 2 → 3, Frostschloss 3 → 2, Höllenschlund 4 → 5).

**Die versunkene Wüste (`layout4.js`, `world4.js`, `level4.js`, `mood4.js`):** Eine riesige Höhle tief unter der Erde
(Radius wie die anderen Ebenen, Decke 30–62 m hoch, gewaltige Felssäulen und Tropfsteine), darin ein Meer aus Sand mit
Dünen, Windrippeln und Treibsand. Im Norden steht die große Pyramide (60 m breit, 40 m hoch), im Tal sechs kleinere, alle
begehbar: Torbau, Gang durch die Schräge, eine Halle mit Säulen, Fackeln, Sarkophagen. Drei davon bergen einen Sonnenstein auf
einem Altar – wer ihn berührt, weckt die Wächter; bleibt man dabei, lädt er sich auf und schickt einen Lichtstrahl durch die
Spitze. Andere Pyramiden halten Schätze oder eine Grabkammer mit Zwischenwand. Dazu fünf von sieben Orten: Karawanen-Rast
(Feuer heilt), Obeliskenkreis, Säulenhalle eines Tempels, Gerippe im Sand, Kristallgrotte, Treibsandfeld, Sphinx. Die Oase
heilt. Gefahren: Treibsand (bremst, zieht hinab), Pfeilfallen im Gang der großen Pyramide, Hinterhalte aus dem Sand,
Schakalrudel, Speerfallen in der Gruft. Gegner (Paket „Sonnengrab“): Mumie (steigt aus dem Sarg auf), Sandskorpion (bricht
aus dem Sand, sticht oder kneift), Wüstenkobra (Giftspucke im Bogen, beißt aus der Nähe), Schakal (heult im Rudel),
Grabgeist (Fluch, kratzt aus der Nähe), Grabwächter (Chepesch-Hieb, Rundhieb, blockt mit dem Schild), Sandgolem (Elite am
dritten Sonnenstein: Faust, Sandstampfen, Brüllen bei halbem Leben), Skarabäen; Fenneks als Tiere.
**Boss Kheret, der Skarabäuskönig:** Scherenhieb, gräbt sich ein und bricht unter einem Spieler hervor, Giftsalve,
Sandwirbel um die Spieler, Skarabäenschwarm (die Käferwolke fliegt zum Ziel); ab zwei Dritteln stürzt Sand von der Decke
(Sandregen), Hände greifen aus dem Boden. Jeder Angriff hat seinen Effekt aus
dem Paket; die Sonnensteine laden mit einem Lichtkreis und schicken erweckt eine Lichtsäule bis an die Höhlendecke. **Vier Stimmungen:** Sonnengrotte (ein Sonnenkristall in der Decke taucht alles in warmes Licht),
Sternenhöhle (Glühwürmchen an der Decke wie ein Sternenhimmel, Fackeln), Sandsturm (Sandböen, kaum Sicht), Glutsand
(glühende Lavaadern in der Decke, aufsteigende Glut). Musik: Sandmeer, Grabkammer, Der Skarabäuskönig.
**Bauten (Paket „Sonnengrab“):** Die große Pyramide (60 m) hat Portal mit Goldpharaonen, Prozessionsweg, Gang mit
Pfeilwänden und eine Halle mit Säulenring, Kolossen, Thron, Anubis- und Horusstatuen, Reliefs, Bannern, Sternenuhr,
Sonnenbarke, Gong und Seelenwaage; vor dem Tor liegt der Siegelstein, der mit dem Tor versinkt. Nach dem Sieg fallen die
zwölf Kacheln des Einsturzbodens, unten glüht das rote Portal, und an der Wand steigt das Sonnenportal auf. Die kleinen
Pyramiden (S/24 skaliert, mindestens 22,5 m, damit der Gang hoch genug ist) haben je eigene Einrichtung: Sonnenstein mit
Lotussäulen und Särgen; Schatzkammer mit Gold, Totenmaske, Ankh, Skarabäus, Horusauge und Schlüssel; Gruft mit Grabtor,
Schrein, Totenbuch, Schriftrollen und Speerfallen. Im Sand liegen alle neun Orte: Karawane, Obeliskenkreis, Tempel mit
Pylon und Säulengängen, Gerippe des Sandwurms, Bernsteingrotte, Treibsandfeld, Sphinx mit Widderallee, Baustelle mit
Stufenpyramide und ein Grabtunnel in der Höhlenwand; dazu Felssäulen bis zur Decke, Sandfälle, Lichtschächte,
Tropfsteine, Felsbögen und eine Allee aus Widdersphingen vor der großen Pyramide. Innenräume werden nur in der Nähe
gezeichnet (Quest).

**Globus und Bestiarium.** Die Weltkarte zeigt alle fünf Regionen: Grasland (Blüte), Frost-Kontinent im Norden
(Schneeflocke), Mine (Spitzhacke), Wüsten-Kontinent im Südosten (Pyramide mit Sonne) und Höllenschlund (Flamme). Wählt man
eine Ebene, dreht sich der Globus um seine Achse und neigt sich zusätzlich, bis die Region zum Spieler zeigt; der Marker
springt kurz auf, pulsiert und sendet Lichtringe über die Karte. Im Bestiarium auf der Empore steht für jede der fünf
Ebenen ein Sockel mit Banner in der Farbe der Region.

**Frostschloss mit „Nordlicht“.** Kit, Figuren und Effekte der Ebene 2 kommen aus dem Paket „Nordlicht“ (gleiche Namen wie
Raureif, auf der Quest die leichtere Mobil-Fassung des Kits). Seine Zusatzmodelle prägen die Karte: Eishöhle und Wachtruine
gibt es jetzt in jeder Karte (Tunnel und Mauern aus Nordlicht), der See, die Gletscherspalte und der Schlosshof sind
Nordlicht-Modelle, die Eissperre im Torbau zieht beim Öffnen ihre Eisspieße ein, das Minentor in der Hofwand zerbricht nach dem
Sieg über Hrimgar, Grubenlampen schwingen am Stollen und Gipfel krönen die Bergkette. Das Polarlicht der Polarnacht ist ein
eigener Shader: fünf lange Vorhänge hoch über den Bergen mit scharfem grünem Saum, darüber violett verglühend, senkrechten
Lichtstrahlen, die flackern und driften, Faltenwurf, der am Band entlangwandert, und Helligkeitswellen; additiv mit Bloom.

**Wüste mit „Sonnenfeuer“.** Die Überarbeitung des Wüsten-Pakets bringt detailliertere Bausteine, Figuren und Effekte (auf der
Quest die Mobil-Fassung des Kits) und 15 Zusatzmodelle. Das Sonnentor der großen Pyramide sinkt mit seiner eigenen Animation
in den Boden, sobald alle drei Sonnensteine erweckt sind; darüber zeigt das Sonnenzeichen den Fortschritt: je erwecktem Stein
erscheint ein Lichtkranz um eine der drei Sonnen, und wenn das Tor aufgeht, glüht das ganze Zeichen auf. Die Oase ist ein See
mit treibenden Seerosen und Lotuslaternen am Ufer, die Gruft hat Zwischenwände mit Fries und ein Schreiberpult. An der Decke
hängen Tropfsteine und Wurzeln; in der Sonnengrotte ein großer Sonnenkristall, in der Sternenhöhle Sternenflecken zwischen den
Glühwürmchen, im Glutsand pulsierende Glutadern. Glutbecken flankieren den Eingang der Halle, den Tempel und die Sphinx,
Schlangenfackeln brennen in den Pyramideneingängen und am Grabtunnel, Sonnenuhren stehen bei Karawane und Obelisken, und
Wüstenrosen liegen im Sand und in der Bernsteingrotte.

**Statusbuch „Herzblatt“ und genauere Runen.** In VR sitzt am linken Griff ein Zauberbuch (Paket „Herzblatt“): einmal den linken
Abzug drücken klappt es auf (links die sechs Zauberplätze mit Runen und Manakosten, rechts Leben, Ausdauer und Mana), noch einmal
drücken klappt es zu. Mitspieler sehen das Buch an der linken Hand auf- und zuklappen, mit den echten Werten, und die geöffnete
Holokarte eines Mitspielers schwebt sichtbar vor ihm. Die Runen-Erkennung rastet nicht mehr vorzeitig ein: Solange die Zeichnung
noch der Anfang einer anderen ausgerüsteten Rune sein kann (z. B. die erste Windung einer Spirale gegen den Kreis des Feuerballs),
wird weitergezeichnet; Schwellen und Verweilzeiten sind strenger, die Spirale wird in beiden Drehrichtungen, mit 1,5 bis 2,5
Windungen und in jeder Lage erkannt.

**Auftritt des Drachen (Ebene 5).** Zu Beginn ist die große Plattform leer. Erst wenn Vharok, der Glutritter, besiegt ist
(Wegmal auf der Weltenkarte, eigener Zieltext) und jemand die Arena betritt, fällt ein Schatten über den Schlund: Azgoroth bricht
aus den Wolken, kreist 3,4 s, steht kurz in der Luft und stürzt in 0,4 s in die Mitte (Warnkreis 8 m, Treffer im Umkreis von 7,5 m,
danach eine Feuerwelle zum Überspringen). Die übrigen Wachen der Plattform vergehen beim Aufprall, bis zum Ende seines Gebrülls ist er
unverwundbar. Wer zu früh kommt, erfährt, was noch fehlt. Ablauf in `himmelssturz()` (`feuerkampf.js`), der Host führt die Flugbahn;
Gleitflug und Himmelssturz sind Bewegungen des Phönix (gleiches Skelett).

**Endkampf in zwei Formen (Ebene 5).** Azgoroth, der Lavadrache, hat 1600 statt 2200 Leben und diese Grundangriffe: Prankenhieb, Biss,
Krallenfolge, Schwanzfeger, Flügelböe (verlangsamt), Lavaspur, Feueratem, Feuerwalze (schwenkender Atem), Sprung (ab der zweiten
Stufe mit Feuerwelle zum Überspringen), Sturmlauf, Glutbälle, Eruptionen, Feuertornados, Meteore, Erdspalter, Speerbann und
Obsidianpanzer. Der tödliche Treffer beendet
den Kampf nicht: Der Drache rollt sich ein, eine Magmahülle schließt sich um ihn (5,4 s Verschnaufpause, je Spieler ein Heil- und
ein Manatrank), sie platzt, und **Azgoroth, der Phönixdrache** bricht hervor (2900 Leben, eigener Balken; Schwierigkeit und
Spielerzahl skalieren beide Formen wie bisher). Er wechselt zwischen Luft und Boden. *Luft* (kreist, schwebt am Spieler oder kreuzt
die Arena): Feuerspucke, Salve im Bogenflug mit Vorhalt, Sturzflug entlang einer roten Bahn, Flammenbahn im Überflug, Federhagel,
Feuerrad, Glutsaat im Kreisflug, Feuerkranz (Ringe aus Kugeln), Sonnennova (nur unter ihm ist man sicher), Feuertornados, Glutring (zwei Kränze aus
Lava mit einer Lücke).
*Landung* nach einem Sturzflug oder als Himmelssturz, jeweils mit Feuerwelle. *Boden* (11–16 s): Krallenfolge, Sturmlauf,
schwenkender Feueratem, Flügelsturm, Schwanzfeger, Stampfer mit bis zu drei Feuerwellen; dann hebt er wieder ab. Lockt man eine der
beiden Formen beim Sturmlauf gegen eine Basaltsäule, ist sie 2,4–3 s benommen und nimmt 25 % mehr Schaden; Säulen geben auch Deckung
vor dem Atem. Bei 62 % und 30 % Leben wird der Phönix schneller, zuletzt fallen Meteore. Dasselbe Muster kommt nie zweimal
hintereinander, solange es eine andere Wahl gibt. Treffer zählen am Rumpf und am Kopf (`spots`). Code: `v2/js/level5.js` (Drache,
Ablauf), `v2/js/feuerkampf.js` (gemeinsame Angriffe, Wiedergeburt, Phönix), `v2/js/azgoroth.js` (Modelle, Bewegungen, Effekte).
Auf der Quest laden leichtere Modelle, und gleichzeitige Einschläge sind gedeckelt (darüber nur Funken).

Sechs Angriffe des Endbosses nutzen die Bausteine der übrigen Bosse (`werk()` in `feuerkampf.js`, gezeichnet in `bosswerk.js`):

| Form | Angriff | So weicht man aus |
|---|---|---|
| Lavadrache | **Erdspalter:** zwei bis drei Schläge, je vier Keile von 15 m brechen auf | nach jedem Schlag in den Keil daneben |
| Lavadrache | **Speerbann:** fünf Speere spannen einen Flammenstern um den Spieler | in der Mitte bleiben oder ganz hinaus |
| Lavadrache, ab 66 % | **Obsidianpanzer:** eine Kuppel aus Schuppen, die nach 3,6 s platzt | bei 5,5 % Schaden zerbricht sie, er ist 3,4 s benommen |
| Phönix, Luft | **Feuergeister:** rasen nacheinander über angezeigte Bahnen, ab 62 % kehren sie um | seitlich aus der Bahn |
| Phönix, Luft | **Sonnenfinsternis:** die Halle wird dunkel, nach 3,45 s stürzt die schwarze Sonne herab | hinter eine Basaltsäule, türkise Pfeile zeigen dorthin |
| Phönix, Boden | **Flammensicheln:** zwei Fächer, dann zwei Sicheln über Kreuz | springen oder in die Lücke |

**Die großen Angriffe.** Jede Form hat sechs Angriffe, die es nur beim Endboss gibt (Regeln in `drachenmuster.js`, Bilder in
`drachenbild.js`, eigene Bewegungen im Modell):

| Form | Angriff | So weicht man aus |
|---|---|---|
| Lavadrache | **Schwanzspeer:** sticht zu, pumpt Lava in den Boden, dort schwillt eine Glutblase an und platzt | weg vom Einstich, danach weit weg von der Blase |
| Lavadrache | **Lavaströme:** drei bis fünf Mäander teilen die Arena, zuletzt birst die Kruste breiter auf | auf dem Stein dazwischen bleiben, Abstand zum Rand |
| Lavadrache | **Schlund:** atmet ein, zieht alle heran, beißt zu und speit alles in zwei Fächern aus | gegen den Sog anlaufen oder hinter ihn |
| Lavadrache | **Flammenkäfig:** ein Feuerring teilt die Arena, niemand kommt hindurch | vorher für eine Seite entscheiden |
| Lavadrache | **Obsidianflosse:** taucht in den Lavaboden, mehrere Flossen jagen die Spieler, dann bricht er hervor | Bögen laufen, die echte Flosse erkennen |
| Lavadrache | **Kataklysmus:** der Boden zerspringt in Schollen, dreimal bricht ein anderes Drittel auf | auf eine dunkle Scholle |
| Phönix, Luft | **Krallenzug:** reißt im Tiefflug vier Furchen auf, die danach der Reihe nach aufbrechen | seitlich hinaus und nicht zurück |
| Phönix, Luft | **Schraubensturz:** bohrt sich in den Boden, das Feuer blüht in Blättern auf | loslaufen, sobald das Zeichen stehen bleibt, dann zwischen die Blätter |
| Phönix, Luft | **Sonnenei:** rollt sich in seine Schwingen, ein Lichtfaden hängt an jedem Spieler, Sonnenbögen fallen | nach außen laufen, bis der Faden reißt |
| Phönix, Luft | **Spiegelflug:** drei bis fünf Ebenbilder stürzen zugleich quer durch die Arena | zwischen die Bahnen |
| Phönix, Luft | **Randsturm:** fliegt rasend um den Rand und schießt Glutfedern über angezeigte Bahnen | in die Lücken, die Federn kommen der Reihe nach |
| Phönix, Luft | **Supernova** (immer in der letzten Stufe): fünf Sekunden Aufladung, dann verbrennt die ganze Arena | eine türkise Phönixträne holen, sie schützt |

Dazu die **Rückwoge** am Boden (Feuerwellen laufen vom Rand zur Mitte) und neue Fassungen von Lavaspur (schlängelt), Sprung (zieht eine
Feuerspur) und Meteoren (zerspringen beim Einschlag).

**Je schwerer, desto mehr Angriffe.** `STUFE` in `drachenmuster.js` sagt, ab welcher Schwierigkeit ein Angriff dazukommt. Der Lavadrache
kennt auf Leicht, Mittel, Schwer und Experte 11, 15, 20 und 23 Angriffe, der Phönixdrache 14, 19, 24 und 27.

Angriffe, die im laufenden Kampf noch nicht dran waren, kommen bevorzugt. `sim.boss.nur = 'panzer'` legt den Endboss zum Prüfen auf
einen Angriff fest.

**Nebel-Timer in der Holokarte.** Jede Ebene beginnt mit 15 Minuten bis zum Nebel. In der Holokarte läuft ein Ring außen um den
Rahmen von Norden im Uhrzeigersinn ab (60 Striche, einer je Viertelminute; türkis, ab 5 Minuten bernstein, in der letzten Minute
rot pulsierend), darüber schwebt die Anzeige „NEBEL IN 12:34“ zum Spieler gewandt. Zieht der Nebel auf, zeigt sie „NEBEL ZIEHT ZUM
BOSS“ mit dem Radius der sicheren Zone, und auf der Karte markiert ein roter Ring die Zone. Nach dem Sieg über den Boss verschwindet
der Timer. Im Koop kommt die Zeit beim Mitspieler aus dem Schnappschuss des Hosts.


## Größe der Kampfarenen

Alle Kampfplätze sind so bemessen, dass man dem Boss seitlich ausweichen, mit dem Dash (4,6 m) wegkommen und zu viert Abstand halten kann. Die Mitte
bleibt frei, Einrichtung steht am Rand, Säulen und Felsen als Deckung liegen auf etwa zwei Dritteln des Halbmessers.

| Ebene | Bosskampf (Halbmesser) | vorher | Miniboss | vorher |
|---|---|---|---|---|
| 1 Grasland | Lager 18,5 m | 13 m | Wiese des Dornenkeilers, 12 m frei | 8 m |
| 2 Frostschloss | Schlosshof 22 m | 17 m | Siegelplatz des Frostriesen 11,5 m eben | 8 m |
| 3 Kohlemine | Wächterhalle 19 m, bis 12 m hoch | 11,6 m | Nest der Kristallwitwe 10 Zellen | 7 Zellen |
| 4 Versunkene Wüste | Pyramidenhalle 52 × 52 m, Säulen am Rand | Säulenring bei 15 m | dritte Pyramide, Seitenlänge 36 m | 25–28 m |
| 5 Höllenschlund | Plattform 30 m | 24 m | Vorsprung 11,5 m | 8 m |

- Die Maße stehen in den Plänen (`layout1.js` `L.camp.r`, `layout2.js` `castle`, `layout3.js` `HALLE`/`NEST`, `layout4.js`, `layout5.js` `PLAT_R`/`VORSPRUNG`).
  Angriffe, Flächen und Auftritte rechnen mit diesen Werten.
- `leine` in den Werten der Bosse und Minibosse sagt, wie weit sie sich vom Startplatz entfernen dürfen, bevor sie heimlaufen. Sie muss größer sein als der
  weiteste Punkt der Arena (beim Drachen auch als sein Anflug), sonst bricht er mitten im Kampf ab.
- Ebene 5: `neu(x, z)` in `layout5.js` rechnet Plätze aus der ersten Fassung auf die größere Plattform, Insel, Vorsprung und Halle um; `GANGZ` ist die
  Verschiebung der Gänge.
- Mine: In der Wächterhalle sieht man weiter als in den Strecken. `world3.js` meldet dafür `mehr.v` (Sichtweite der Bausteine) und `mehr.nebel`.

## Kampfarenen der Bosse (`arenen.js`, `arenaplan.js`, `tools/arena/`)

Jede Boss-Arena ist ein eigener Ort mit eigenem Baukasten. Alle Bausteine einer Arena teilen sich **einen** Stoff (Farb-, Relief- und
Glutbild, am PC 4096², auf der Quest 2048²), also einen Zeichenaufruf je Kachel. Die Mitte bleibt frei, Einrichtung steht am Rand, Deckung auf etwa zwei Dritteln des Radius.

| Ebene | Arena | Bausteine |
|---|---|---|
| 1 | Ahnenhain (Lager des Waldriesen) | Trilith, Nische mit Standbild, Bruch, Wurzeltor, hohle Ahneneiche, Runenstele, Feuerschale, Thron, Laternengirlande |
| 2 | Winterhof (Burghof von Hrimgar) | Glasfenster (zwei Motive), Ritternische, gefrorener Wasserfall, Strebepfeiler mit Laterne, Säule mit Eiskrone und blauem Feuer (Deckung), Laternenkette, Thron vor Eisfächer, Feuerbecken, Kristallgruppe |
| 3 | Halle der Zwergenkönige (Wächterhalle von Morl) | Zwergenkönig auf Kriegshammer, Schmelzofen mit Gesicht und Gussstrahl, Kristallader, Königstor (Schauseite auch zum Stollen), Nordnische, Pfeiler mit Laterne, Rippe und Kassettenstück der Kuppel, Kristallkrone, tragende Säule (Deckung), Kette, Feuerbecken, Amboss mit Goldbarren |
| 4 | Sonnentempel (große Pyramide, Kheret) | Wandbild, Osirisnische, Tor, Löwenbrunnen mit Sandfall, Nordwand mit Strahlenbogen, Pilaster, Obelisk, Ecksockel mit Götterkoloss (Anubis, Horus, Sachmet, Thot), Papyrussäule (Deckung) mit Gebälk und Ampeln, geflügelter Skarabäus, Thron mit Kobras, Feuerschale, Goldschatz, Sonnenbarke, Gratrippe |
| 5 | Krone der Drachen (Plattform über dem Lavasee, Azgoroth und Phönix) | Brüstung mit Stacheln und Glutkugeln, Hörnertor, Schwelle, Drachenschädel (32 m breit) mit Lavastrom, Feuerschale, Reißzahn (Deckung), Beckenrand der Lavabecken, Riesenkralle, Kette, Feuerkorb, Feuerpylon, Drachenstatue, zwei Arkaden eines zerborstenen Kolosseums |

- **Modelle** (`tools/arena/a<N>.py`, Werkzeug `werk.py`): Blender als Python-Modul (`pip install bpy --target <Ordner>`, `BPY=<Ordner>`). `python3 a1.py schau`
  macht Vorschaubilder, `python3 a1.py backe` backt und schreibt das GLB. Vorderseite ist −y (im Spiel +z, zur Mitte). Gravuren kommen aus `zeichen.py`.
- **Boden** (`boden.py <N>`): Höhenfeld in Metern, daraus Farbe, Relief und Glut. Linke Bildhälfte = ein Sektor (im Spiel abwechselnd gespiegelt), rechts
  oben das Mittelbild. `<name>_oben.jpg` zeigt den fertigen Boden von oben.
- **Sicht im Burghof** (`hofblick.js`): Die Ringmauer verdeckt vom Hof aus das tiefer liegende Tal und vom Tal aus den Hofboden. Solche Zellen werden nicht
  gezeichnet; durch das Tor bleibt alles sichtbar. Spart im Hof rund ein Drittel der Dreiecke.
- **Halle in der Mine**: Fels und Sohle werden im Umkreis der Halle weggelassen (`inHalle` in `world3.js`), dahinter bleibt ein Felsring stehen. Baukasten und Boden lesen das
  Lichtfeld der Grube (`grubenlicht`), die Lampen dazu setzt `koenigshalle` in `arenaplan.js`. Das Spinnennest liegt nie neben dem Königstor.
- **Sonnentempel** (`sonnenhalle.js`): Die große Pyramide verliert im Spiel ihr altes Innenleben (`hohlePyramide` lässt die Dreiecke der Halle weg und rückt den Schacht
  in die Mitte). Decke mit funkelnden Goldsternen, Sonnenbarke mit Lichtkegel und Sandfälle sind eigene Shader. Boden und Bausteine haben eigenes Licht
  (`TEMPELLICHT` in `arenen.js`: Sonne der Barke mit Säulenschatten, Feuerschalen, nachtblauer Deckenschein; im Kampf rot). Nach dem Sieg bricht das Mittelbild in
  22 Platten ein (`einsturz()`), darunter liegt der Schacht zum Höllenschlund.
- **Vorladen**: `tools/arena/vorrat.py <N>` trägt die Dateien der Arena in `vorrat.js` ein.
- **Packen** (`packe.sh <N>`, braucht `MESHOPT`): GLB für PC und Quest, Fernstufen (`stufen.mjs`: gröbere Dreieckslisten auf denselben Ecken, Efeu und Farn
  werden ausgedünnt) und Bodenbilder nach `assets/arena/`. Kit und `_fern.bin` gehören immer zusammen.
- **Krone der Drachen** (`drachenkrone` in `arenaplan.js`, gebaut in `glutthron.js`): Die Plattform hat 24 Randstücke zu 15° (Tor im Süden, Schwelle vor dem Schädel im
  Norden). Zwölf Schalen stehen alle 30°, sechs Reißzähne (Deckung, `L.cover`) auf Radius 18,5 bei ±45°, ±90°, ±135°, sechs Lavabecken (`L.pools`) dazwischen auf 20,8. Außerhalb
  im See: Krallen (35), Ketten und Körbe (32,9), Statuen und Pylone (34,6), Arkaden (46,5). Portal und Truhe erscheinen vor dem Rachen des Schädels. Fehlt der Baukasten, baut
  `glutthron.js` die alte Plattform. Das Licht rechnet `GLUTLICHT` in `arenen.js` (Schädel, Pylone, Schalen, Becken, Lavaschein von unten); `satt` in `DATEN` hält die Glut farbig.
- **Grundriss** (`arenaplan.js`, nur Zahlen): setzt Bausteine, Feuer, Kronen, Hindernisse und Truhe in `L.arenaBau`. Winkel zählen vom Eingang aus.
- **Im Spiel** (`arenen.js`): Runen pulsieren in Wellen von der Mitte nach außen; im Bosskampf wechseln sie die Farbe und schlagen schneller
  (`setzeKampf`, `DATEN[N].kampf`). Feinzeichnung aus der Nähe kommt aus einem kachelbaren Rauschbild.
- Der Stoffname muss mit `AR<N>` beginnen, nur dann behält `assets.js` das Glutbild.

## Bauten der Ebenen (`bauten.js`, `bauplan2.js` … `bauplan5.js`, `stadt3.js` … `stadt5.js`, `tools/bauten/`)

Alle Ebenen bekommen von Grund auf neue Gebäude. Sie entstehen wie die Kampfarenen aus eigenen Blender-Skripten, stehen aber draußen in der Karte.

- **Ebene 2, Frostschloss** (`b2.py`, Kit `b2`): Bergfried 49 m hoch mit Mittelturm, vier Ecktürmen, Strebebrücken und Rosette, dazu ein Torhaus mit zwei
  Rundtürmen, drei Arten von Mauertürmen (24–27 m) und zwei Mauerstücke. Rund um die Ringmauer stehen acht bis neun Türme im Wechsel, am Minentor immer zwei.
  Der Burgberg fällt nicht mehr als glatter Hang ab, sondern als gestufte Basaltklippe mit Schneekappen und gefrorenen Wasserfällen (27 Stücke, offen bleibt die Prunktreppe).
- **Ebene 2, Tal** (`b2_dorf.py`, Kit `b2d`): das **Bergdorf** (Gasthof, Berghütte, Fachwerkhaus mit Treppenturm, Giebelhaus, Stabkirche, Brunnen und Laternen um einen
  Platz mit Lagerfeuer), die **Windmühle** mit drehenden Flügeln und die **Feuerwarte** mit Signalfeuer. Alle drei liegen auf jeder Karte in Sichtweite des Hauptwegs, haben eigene
  Gegner und stehen auf der Weltenkarte. Aus den Schornsteinen steigt Rauch (`dunst.js`).
- **Ebene 3, Bergmannsstadt** (`b3.py`, `b3_stadt.py`, `b3_rand.py`, Kits `b3`, `b3d`, `b3e`): Der Startpunkt der Mine ist keine kahle Kaverne mehr, sondern eine Stadt der Bergleute in einer großen
  Höhle: Gasthaus mit Laubengang, Rundhaus, Treppengiebelhaus, offene Schmiede mit Esse, Kristallmarkt, Förderturm mit drehenden Seilrädern, Pochwerk mit Wasserrad, Speicher, Kran, Felsenhäuser in der
  Wand, zwei Runensäulen und das große Runentor zum Irrgarten. Gleise laufen über den Drehscheibenplatz, ein Lichtschacht fällt durch die Decke. `bauplan3.js` setzt alles und dreht sich mit der Karte, `stadt3.js`
  baut die Höhle (Wände mit Vorsprüngen, Decke, Schacht, Sterne) und das Bewegliche (Räder, Wasser, Korb, Rauch, Licht). Gegner kommen erst hinter dem Tor, dazu zwei Fledermäuse an der Truhe hinter dem Speicher.
- **Ebene 4, Oasenstadt** (`b4.py`, `b4_stadt.py`, Kits `b4`, `b4d`): Um den großen See in der Wüste steht eine ganze Stadt. Der Hauptweg führt durch das blaue Lapistor im Süden, unter dem
  Zeltdach des Basars hindurch, über den Platz mit dem Sternmosaik und durch das Nordtor weiter zur großen Pyramide. Am Ostufer stehen Läden, Wohnhäuser und der Sonnenturm, am Westufer der Palast mit
  Freitreppe (Truhe im Iwan), im Norden hängende Gärten, Wasserturm und Aquädukt, dazu Pavillon, Taubenturm, Springbrunnen und Marktstände. Es bewegen sich Schöpfrad, Segelboot, Taubenschwarm, Wasserfall und Feuerschalen.
  `bauplan4.js` setzt die Stadt (gedreht und gespiegelt je Karte), `layout4.js` legt die Wege hindurch, `stadt4.js` baut Boden, Wasser und Bewegliches.
- **Ebene 5, Schwarze Festung** (`b5.py`, `b5_inseln.py`, `b5_fern.py`, Kits `b5`, `b5f`): Der Gang aus dem Spawnraum endet in einem Torhaus mit Drachenkopf, Fallgitter und zwei Rundtürmen. Vom Felssims
  führen neben dem geraden Damm zwei Rundwege über Kettenbrücken: links zur **Kolossschmiede** (Halle mit Drachenmaul als Hochofen, Fallhammer mit Zahnrädern, Gusskran über der Lava), rechts zum **Seelenkerker**
  (Turm mit hängenden Käfigen und Seelenstein, Seelenbrunnen, der heilt, Galgen). Beide Inseln haben eigene Gegner und eine Truhe und sind über längere Brücken mit der Wachinsel verbunden. Im Lavasee stehen eine
  Ringmauer mit Türmen und im Norden, hinter dem Thron, die geflügelte **Zitadelle**. Bodengegner finden den kürzesten Weg über Dämme und Brücken (`steer` in `feuerkampf.js`). `bauplan5.js` setzt alles, `stadt5.js` baut und bewegt es.
- **Licht**: Ein gemeinsames Leuchtbild je Kit. `lichtstimmung()` stellt je Karte ein, wie stark Fenster (warm) und Eis (kalt) scheinen: am Tag ein Schimmer, nachts und im Sturm warm und
  flackernd, in der Finsternis violett. Weiche Schatten unter Dächern und in Winkeln stecken als Eckenfarbe im Modell (`eckenlicht()` in `werk.py`).
- **Bauplan** (`bauplan2.js`): setzt die Bausteine und ihre Mauern, Lichter, Truhen und Lager. Vorderseite ist immer +Z, Maße in Metern.
- **Werkzeug**: `bauglieder.py` (Wände, Dächer, Fenster, Türme, Schnee, Zapfen) und `hausteile.py` (Blockwand, Fachwerk, Türen, Kamine) bauen auf `tools/arena/werk.py` auf.
  `python3 b2.py schau` rendert eine Vorschau, `backe` rechnet Bilder und GLB, `packe.sh 2 b2 b2d` packt sie mit allen Fernstufen und Miniaturen, `../arena/vorrat.py 2` trägt sie ein.
- **Fernstufen ohne Löcher:** Große Flächen sind einzelne Felder im Atlas. `stufen.mjs` bekommt über `FELDER=0.9,1.0,1.2` (Meter je Stufe) gesagt, ab welcher Größe ein Feld getrennt und nur entlang
  seiner Nähte vereinfacht wird. `zerteile.mjs` teilt Bausteine über 62 000 Ecken in obere und untere Hälfte. `deckung.mjs kit.glb kit_fern.bin [kit_horizont.bin]` misst je Stufe die Löcher in ‰ der Ansicht.
- **Weltenkarte:** `../arena/karte.mjs` nimmt für Häuser die Horizontstufe mit einer Farbe je Fläche (`NAH`), alles andere wird gerastert. Bauten und Arena fallen auf der Karte nie der Dreiecksgrenze zum Opfer.
- **Ein Bündel je Bau:** `world2.js` gibt jedem Bau eine eigene Zelle, damit Verdeckung und Fernstufe je Haus entschieden werden.

## Hindernisse nach Maß (`umriss.js`)

Wo es so aussieht, als käme man vorbei, kommt man auch vorbei. Beim Verteilen rechnen die Karten weiter mit einfachen Kreisen und
Strecken (Platzbedarf). Ganz am Ende tauscht `passeAn(L)` sie gegen Formen, die dem sichtbaren Grundriss des Bausteins zwischen Knie
und Kopf folgen (Kreise und Strecken mit Radius, bis zu sieben je Modell). Die Karten selbst ändern sich dadurch nicht.

- **Tafel `UMRISS`**: Name → Höhe und Formen im Maßstab 1, gemessen aus den Modellen (Dreiecke in Kniehöhe bis 1,8 m, Einsinktiefe
  mitgerechnet, danach mit möglichst wenigen Formen eingepasst). Modelle, die nicht in der Tafel stehen, behalten Kreis oder Strecke –
  neue Pakete funktionieren also auch ohne Eintrag. `passeAn` läuft am Ende von `makeLayout1/2/4` und nach `planeLeben`.
- **Quest und PC:** `UMRISS` ist an den Quest-Modellen gemessen. Neun Felsen und Eisgebilde sind im PC-Bausatz anders gewachsen (bis
  1 m); für sie steht die PC-Form in `UMRISS_PC`. `loadLevel` setzt `FASSUNG.pc`, und `pcFormen(L)` tauscht sie erst nach dem Verteilen
  ein. So sind die Karten auf allen Geräten gleich, nur die Hindernisse passen zum jeweils sichtbaren Modell. Nach neuen Bausätzen
  beide Fassungen nachmessen. Achtung: `RK_Aqua` ist fester, leuchtender Kristall und kein Wasser.
- **`c.of`** nennt den Baustein eines Hindernisses; fehlt es, zählt dieselbe Mitte. **`c.genau`** = angepasste Form.
- **`c.fern`** = gilt nur noch für Blicke und Schüsse (alte, einfache Form), nicht mehr für Schritte. War die alte Form viel zu groß
  (sichtbare Fläche unter 60 %), fällt sie ganz weg.
- **`c.statt`** = `[ax, az, bx, bz, Radius]`: Eine Wand, deren sichtbare Kante woanders steht als beim Verteilen angenommen
  (Pyramiden, Stufentempel, Klippenfuß des Frostschlosses, Eishöhle). `null` = am Ende gar keine Wand: Die Eishöhle ist hinten offen
  und durchlaufbar.
- Dinge unter 1,15 m blockieren Schritte, aber keine Schüsse (`niedrig`); über ihre dünnen Zacken steigt man hinweg.
- **`FEST`**: Dinge, die beim Verteilen kein Hindernis bekommen, aber fest aussehen (große Schädel, Austernpilze ab Kniehöhe, der
  Ankunftsbogen der Wüste), bekommen es hier. Was an der Decke hängt oder auf Regalen steht, zählt beim Zuordnen nicht mit.
- In der Wüste hält die Bernsteingrotte immer eine Gasse zur Truhe frei, und die Prachtallee stellt keine Sphinx mehr in eine
  Pyramidentür (kam etwa auf jeder hundertsten Karte vor).

Gemessen (Fläche, die frei aussah und trotzdem sperrte, je eine Karte): Frostschloss 353 → 130 m² (der Rest ist der Klippenfuß und die
Kanten der Gletscherspalte), Wüste 801 → 176 m² (Rest: Felsen am Hang, Oasenbecken). Erreichbarkeit aller Truhen, Lager und Ziele:
400 Wüsten-, 160 Grasland- und 160 Frostkarten ohne Ausfall.

## Sterben

Die Sterbeclips der Figuren spielen auf der Stelle. `v2/js/sterben.js` verbindet sie mit Ort und Treffer; `view.js` (`startDeath`, `updateDeath`) ruft es auf.
Alles passiert nur im Bild, die Simulation entfernt den Gegner wie bisher.

- **Schwung:** Wer rannte, rutscht aus (geglättetes Tempo `v.wx`/`v.wz`). Der tödliche Treffer schiebt den Körper weg: Das Ereignis `kill` trägt dafür die Richtung `w`
  (vom Schützen zum Gegner) und die Wucht `k` (Anteil des Treffers am Leben). Brand und Gift stoßen nicht. Große Figuren schiebt es kaum, Bosse gar nicht. An Kanten, Gruben und
  Wänden endet die Bewegung.
- **Fallrichtung:** Die Figur dreht sich um höchstens 45°, damit ihr Clip mit dem Stoß fällt.
- **Aufschlag:** `TOD` enthält je Figur den gemessenen Zeitpunkt, den Versatz des liegenden Körpers und seine Ausdehnung. Dann staubt es, der Körper federt kurz nach, ein dumpfer Laut
  (`umfall`, `umfallk`), bei Minibossen und Bossen bebt der Boden. Schatten, Staub und Glut sitzen unter dem Körper statt am alten Standplatz (beim Frostkoloss 3,6 m daneben).
- **Vergehen:** Der Körper löst sich erst auf, wenn der Clip zu Ende ist und er kurz gelegen hat (0,55 s, Minibosse 0,9 s, Bosse 1 s). Geister schlagen nicht auf, sie verwehen im Sinken.
- **Neue Figur:** Clip messen (Schwerpunkt der Eckpunkte je 0,05 s) und eine Zeile in `TOD` eintragen; ohne Zeile gilt der Aufschlag bei 60 % des Clips.
- **Gefallene Mitspieler:** Ihr Körper bleibt liegen, wo er fiel. Wer weitergeht, während er auf Hilfe wartet, ist als Seelenlicht zu sehen. Wiederbeleben geht am Körper und an der Seele.
- **Kleintiere** (`fauna.js`) fallen mit der Schwerkraft statt gleichmäßig und versinken danach im Boden.
- **Auftritte** (`e.fest`): Der Sturz des Drachen läuft bis zum Ende, auch wenn gerade niemand in der Nähe ist. Bricht ein Boss den Kampf ab, landet er und ist wieder verwundbar.

## Technik: Platzierung, Speicher und Vorwärmen (22.12.2026)

- **Nichts steckt ineinander, nichts schwebt:** Alle Karten prüfen beim Würfeln die Grundflächen ihrer Bauteile
  (`v2/js/placing.js`, Klasse `Footprints`): Was nicht passt, wird verschoben, verkleinert oder weggelassen. `v2/js/stand.js` liefert
  den tiefsten Bodenpunkt unter einem Bauteil und legt flache Dinge schräg an den Hang. Neue Bauteile brauchen nur einen Eintrag
  in der `FOOT…`-Tabelle der Ebene.
- **Nur eine Welt im Speicher:** Eine Ebene wird beim Betreten gebaut und beim Verlassen freigegeben (`dropWorlds` in `main.js`).
  Jede Welt braucht dafür `dispose()`.
- **Schlanker Start:** Vor dem Hauptmenü laden nur Schloss, Stäbe und Beute. Ebene 1 und die Zaubereffekte folgen im Hintergrund, die
  jeweils nächste Ebene lädt schon beim Sieg.
- **Vorwärmen (`v2/js/warm.js`):** Solange das Bild schwarz ist, werden alle Shader der Ebene übersetzt (Welt, Gegner, Beute,
  Lebensbalken, Zaubereffekte) und ein Bild lang wird alles einmal gezeichnet. Texturen und Formen liegen danach auf der
  Grafikkarte, im Spiel ruckelt nichts mehr beim ersten Anblick. Gegnerarten merkt sich `loadLevel` von selbst.
  Lichter dürfen im Spiel nicht aus- und eingeblendet werden (sonst übersetzt die Brille alle Shader neu) – Helligkeit 0 genügt.
- **Weltmatrizen (`v2/js/scenegraph.js`):** Ausgeblendete Zweige der Szene (das ganze Schloss während eines Runs, ferne Tiere) kosten
  keine Rechenzeit mehr; feste Gruppen mit `still()` anlegen. `hinten()` sagt, was deutlich hinter dem Rücken liegt: Gegner ab 14 m und
  Tiere ab 9 m werden dort weder bewegt noch gezeichnet.
- **Wegsuche (`v2/js/nav.js`):** In den offenen Ebenen (Layout mit `offen: true`) laufen Gegner um Mauern, Ruinen und Spalten herum
  (Abstandsfeld um jeden Spieler, höchstens rund 0,5 ms je Bild). Schmale Türen stehen in `L.tueren`. In der Mine führt
  `steer()` über die Streckenkreuze, und jede Strecke behält 1,2 m Durchgang. Wer in `sim.move` kaum vorankommt, weicht zur Seite aus.
- **Zellenweises Zeichnen (`v2/js/cells.js`):** Feste Bausteine liegen je Material in einem einzigen Netz, sortiert nach Zellen. Vor jedem
  Bild wählt `sichten()` die Zellen im Blickfeld und in Reichweite, nahe zuerst, und zeichnet sie gebündelt (`WEBGL_multi_draw`).
  `StaticBatch` baut darauf auf: `range` ist die Sichtweite, `cell` die automatische Zellgröße, `frei` nennt Zellen, die ein eigenes Netz
  behalten, um sie einzeln ein- und auszublenden. Große Flächen (Gelände, Höhlendecke) teilt `kacheln()`, volle Bäume füllt `Scatter` als
  Instanzen. `ZELLEN.alles = true` zeichnet alles (Vorwärmen, Prüfwerkzeuge). Neue feste Teile also nie einzeln mit `group.add` setzen.
- **Bergung (`v2/js/bergung.js`):** Nimmt das Gerät dem Spiel den Grafikspeicher weg (Standby, Speicher knapp), fehlen die Kopien der Modelle im
  Arbeitsspeicher, und das Bild bliebe schwarz. Dann sichert das Spiel Spielstand, Münzen, Zauber, Tränke, Ebene und Lobby in `sessionStorage`, zeigt
  einen Hinweis und lädt die Seite neu. Beim nächsten Betreten des Schlosses fragt ein Fenster „Dein Abenteuer wartet“, ob es am Anfang derselben Ebene
  weitergehen soll (`laufFortsetzen` in `main.js`). Gäste treten ihrer Lobby von selbst wieder bei. Höchstens dreimal in 15 Minuten von selbst, danach mit
  Knopf. Dasselbe Angebot kommt, wenn die Brille VR mitten im Lauf beendet. Test: `WEBGL_lose_context`.
- **Mondlicht auf Bauten:** `lichtstimmung({ mond: [r, g, b] })` in `bauten.js` hebt Mauern und Dächer der gebackenen Bauten in dunklen Karten sanft an
  (Polarnacht, Finsternis), ohne ein weiteres Licht zu kosten.
- **Schlanke Geometrie:** `schlicht()` in `assets.js` erkennt flach schattierte Kits, teilt gleiche Ecken und lässt die Normalen weg
  (`flatShading`). `schlank()` in `cells.js` speichert Normalen, Eckfarben und Bewegungsdaten kompakt und gibt die Kopie im Arbeitsspeicher
  nach dem Hochladen frei. Weltnetze haben danach kein `array` mehr; wer es lesen will (Prüfwerkzeuge), setzt vorher
  `globalThis.RW_BEHALTEN = true`.
- **Geteilte Materialien:** Gleiche Kit-Materialien gibt es nur einmal. Wer eines umfärben will, nimmt `eigenesMat(mat)`, sonst ändern sich
  alle Bausteine mit demselben Stoff.
- **Ferne Figuren:** `takt()` lässt Gegner und Tiere in der Ferne nur jedes zweite oder dritte Bild rechnen, ihre Skelette ruhen dazwischen
  (`skeleton.rast`). Die Schatten aller Gegner sind ein Aufruf (`updateSchatten` in `view.js`), Schadenszahlen kommen aus einem Schriftbogen.
- **Bildrate der Brille (`v2/js/tempo.js`):** „auto“ läuft mit ruhigen 72 Hz; in den Einstellungen lässt sich die Rate festlegen.
  Reicht das an einer Stelle nicht, beginnen die gröberen Fassungen der Ferne früher (Faktor 1,5, dann 2,2, `ZELLEN.naeher` in `cells.js`), und
  Kleinkram mit begrenzter Sichtweite verschwindet eher (`ZELLEN.enger`, Faktor 0,76 und 0,58). Bei starkem Ruckeln greift das nach anderthalb
  Sekunden, sonst nach zehn. Nach einer Minute ohne Aussetzer geht es eine Stufe zurück; ruckelt es dann binnen einer halben Minute wieder, bleibt es
  für diese Ebene bei der gröberen Stufe. Die Bildraten-Anzeige in den Einstellungen nennt die Stufe („Ferne gröber“).
- **Grobformen (`v2/js/grobform.js`, nur Brille, Option `grob` am `StaticBatch`):** Weit- und Horizontstufe lassen beim Laden weg, was dort schmaler als ein
  Bildpunkt ist (Seitenflächen von Ziegeln, Brettern, Balken), und fassen enge Ecken zusammen. Die schweren Dächer und Mühlen halbieren sich, ohne neue Dateien.
- **Gleiche Bauart (`spawn` und `gleiche` in `sim.js`, `createEnemy` in `view.js`, `Hindernis` in `collide.js`, `Lage` in `lebenswelt.js`):** Objekte, die
  je Bild zu Dutzenden gelesen werden, haben alle dieselben Felder in derselben Reihenfolge. Sonst liest der Browser sie langsam und legt für jede
  gelesene Kommazahl ein Objekt an. Im Grasland sank der Speichermüll dadurch von 309 auf 163 KB je Bild (weniger Pausen durch das Aufräumen).
  Neue Felder an Gegnern oder Datenblättern darum dort in die Vorlage eintragen; keine Objekte mit eigenem `get` in Listen, dafür eine Klasse.
- **Mehrspieler, Verbindung (`net.js`, `hostLost` in `main.js`):** Reißt die Leitung zum Host ab, verbindet sich der Mitspieler 50 Sekunden
  lang von selbst neu. Er bleibt in seiner Welt; der Host erkennt ihn an seiner Kennung (`CID`), gibt ihm seinen Platz zurück und reicht den
  Weltstand nach. Der Weltstand (`MP.log`) hält je Ding nur das letzte `obj`-Ereignis, Schlüssel `k` + `i`/`id`: Neue Ereignisse müssen den
  ganzen Zustand des Dings beschreiben, nicht nur die Änderung. Schließt der Host die Lobby, sagt er vorher `bye`. Wer VR kurz verlässt und
  im selben Run wieder einsteigt, behält seine Zauber (`MP.stash`).
- **Durchsichtige beidseitige Materialien** zeichnet three normalerweise in zwei Durchgängen und bestimmt dafür in jedem Bild das Programm neu.
  `threefix.js` stellt das bei Lichteffekten (additiv, `depthWrite: false`) und flachen Formen ab. Für andere (Spinnweben, Dampf) steht
  `forceSinglePass: true` im Material. Dasselbe passiert, wenn ein Material im selben Bild mit und ohne Instanzen vorkommt: `instanzen()`
  nimmt darum eine eigene Kopie.
- **Weltbau:** `concat()` in `assets.js` schreibt Lage, Normalen und Farben gleich in die schlanke Form. Wer Bausteine selbst durchgeht, liest
  sie über `werte(attribut)` (einfaches Fließkommafeld, je Baustein einmal entpackt), nicht mit `getX`.
- **VR-Turbo (Versuch):** three zeichnet in VR jedes Objekt je Auge einmal, ein Bild mit 150 Zeichenkommandos kostet in der Brille also 300. `v2/turbo.html` ist
  dieselbe Seite mit [super-three](https://www.npmjs.com/package/super-three) 0.181.0 (three-Abspaltung von A-Frame, MIT) und `multiviewStereo`: Beide Augen entstehen in einem
  Durchgang (`OCULUS_multiview`). `tools/fassung.mjs` erzeugt die Datei aus `index.html`, nie von Hand ändern. Der Schalter steht im Hauptmenü unter „Grafik“ und merkt sich die Wahl.
  Geprüft im Testbrowser: Schloss und alle fünf Ebenen für beide Augen bildgleich mit der normalen Seite. Auf einer echten Quest noch nicht erprobt.
  `cameraPosition` wäre im Turbo für beide Augen gleich, dann lägen Fensterblicke und Glanzlichter in falscher Tiefe. `main.js` ersetzt sie dort in jedem Shader
  durch die Augenposition aus `viewMatrix`. Eigene Shader schreiben also wie gewohnt `cameraPosition`.
- **Punktlichter:** `threefix.js` ergänzt den Shader um eine Abfrage: Lichter, die aus oder weiter weg als ihre Reichweite sind, werden je
  Bildpunkt übersprungen. Neue Punktlichter brauchen darum eine Reichweite (`distance` > 0).

### Schloss (`schloss*.js`)

| Datei | Aufgabe |
|---|---|
| `schlossplan.js` | Grundriss: Räume, Türen, Möbel, Kollision je Stockwerk, Boden unter den Füßen, Startplätze, Orte der Tafeln |
| `schloss.js`, `schlossraum.js` | baut Halle und Räume; Licht wird je Ecke eingerechnet (`belichte`), sichtbar ist nur, was man durch offene Türen sieht (`sichtbareRaeume`) |
| `schlossspiel.js` | verbindet Schloss und Spiel: Zeiger, Abzug, Karte, Mitspieler, geteilte Dinge, Klänge nach Entfernung |
| `sammlung.js` | Bewegliches aus dem Bausatz `sd`: Drachenskelett, Fundstücke, Mobiles, Stofftiere |
| `haushalt.js` | Ritterrüstungen, Besen samt Rundflug (`ritt`), Sternenstaub, Staubwedel, Kassenbuch, Strickzeug |
| `uebung.js` | Übungssaal: eigene kleine `Sim` und eigene `View` (entstehen beim ersten Betreten, `weg()` räumt sie beim Verlassen des Schlosses ab), Pendel der Puppen, Schiefertafel. `casting.g` zeigt im Bannkreis auf einen eigenen Spielstand `UG`, danach wieder auf `G` |
| `festzeit.js`, `winterfest.js` | Zeitraum des Festschmucks, Tanne, Tagesgeschenk, Strümpfe, Schneekugel und Schnee; am PC bestehen Tanne und Girlande nah aus einzelnen Nadeln und wechseln in der Ferne auf ihr Netz aus Wedeln (`WI_…_fern`) |
| `dinge.js`, `schlossdinge.js`, `schlosstexte.js` | alles zum Anfassen (`neu({ id, raum, p, r, weite, text, tu, geteilt })`) und die Texte dazu |
| `schlossregung.js` | Gegenstände, die sich beim Anfassen bewegen (`regung.los(id, ort, …)`): Schrank, Truhe, Kessel, Harfe, Standuhr, Grammophon, Tee, Drehbank, Nähmaschine, Alraunen, Himmelsglobus, Aquarium, Gießwolke. `REGT` nimmt ihre beweglichen Teile aus dem Sammelnetz des Raums |
| `schlossleute.js` | Händler, Schaupuppe, schwebender Schaustab; `tafeln` sagt `hubui.js`, welche Tafel offen ist |
| `schlosstueren.js`, `globus.js`, `schlossschilder.js`, `schlosskarte.js` | Türen, Weltenglobus, Schilder, Pergamentkarte mit Irrlicht |
| `spiegel.js` | Spiegelbild: zeichnet den Raum und die Figuren gespiegelt hinter die Glasfläche, ohne zweite Kamera |
| `museum.js`, `trophaeen.js`, `schach.js`, `schachki.js`, `teleskop.js` | Bühnen (laden erst, wenn man davor steht), Trophäen, Schach (Gegner rechnet in einem eigenen Faden), Fernrohr |

- **Raumkoordinaten:** Ursprung in der Mitte der Türwand, x nach rechts beim Eintreten, z negativ in den Raum. `b.P(x, y, z)` gibt den Punkt in der Welt.
- **Lichter:** immer gleich viele (4 wandernde Punktlichter, der Globus, Mond, Himmel), damit kein Shader neu übersetzt wird. Neue Lampen kommen über `b.lampe()` in das eingerechnete Licht.
- **Netz:** `{ t: 'hub', k: 'ding' | 'schach', d }`; der Host reicht es weiter. Geteilte Dinge laufen bei allen, die den Raum gerade sehen.
- **Test:** Jedes Ding muss von einem freien Platz im Raum aus erreichbar sein (`weite`), und die Wege der Karte müssen begehbar bleiben.

## Technik: High-Poly-Pakete je Ebene (`hd.js`, Ebene 1: `morgenhain.js`)

- **Austausch:** `buildLevel` in `main.js` ruft vor jedem Weltbau `setzeHD(id)`. Erst steht überall wieder der alte Baustein in `lib`, dann
  setzen die mit `fuerEbene(id, fn)` angemeldeten Pakete ihre Bausteine an dieselben Namen (`tauscheHD`, `ersetze`). Kartengeneratoren und
  Kollision merken davon nichts, andere Ebenen und das Schloss sehen aus wie vorher. Wer einen Baustein aus `lib` dauerhaft verändert,
  prüft vorher `lib[name].hd` (sonst trifft es das Paket statt des alten Modells). Die ersetzten Bausteine stehen in `verdraengt`
  (`assets.js`), damit `grafikFrei` auch sie von der Grafikkarte nimmt.
- **Rückfall:** `hatHD`/`hatMH` sagt, ob das Paket geladen ist. Fehlen Kit, `_fern.bin`, Bodenbild oder eine Kreatur, läuft die Ebene mit
  den alten Modellen (geprüft).
- **Entfernungsstufen:** `GRENZEN()` in `morgenhain.js` nennt die Wechsel in Metern, je für Quest und PC. `StaticBatch({ stufen: [a, b, c] })`
  schaltet je Zelle: nah, ab `a` und `b` die Fernfassung oder kürzere Dreieckslisten auf denselben Ecken (`userData.fern`), ab `c` die
  Weitstufe (`userData.weit`). `Scatter(dist, ab, art)` schaltet je Pflanze: Bäume voll bis `baum`, mittel bis 38–58 m, dann als
  zusammengefasste Fernbäume; nahes Gras sind Instanzen bis `gras`, danach ein ausgedünntes Band.
- **Figuren:** `figurStufen()` hängt an jedes Netz mit Skelett eine kürzere Dreiecksliste; `onBeforeRender` wählt je Exemplar ab 36 m
  (PC 30 m) den hinteren Abschnitt. Bewegung und Trefferflächen bleiben gleich, denn die Ecken sind dieselben.
- **Einzelteile** (Trittplatten, Schießscharten, Wespennester, Flammen des Lagerfeuers) kosten je einen Zeichenaufruf und werden mit
  `nurNah(teil, meter)` in `world1.js` nur in der Nähe gezeigt, Fangeisen bis 50 m.
- **Gemessen** (Karten 7, 77 und 1234 am Tag, 16 Blicke, Blickfeld 70° × 16:9): Quest im Mittel rund 300.000 Dreiecke, weitester Blick
  (Startweg) rund 450.000 bei höchstens 130 Aufrufen; vorher 440.000 bis 460.000, 780.000 bis 790.000 und bis 175. PC im Mittel rund
  0,9 Mio., höchstens 1,25 Mio.

## Technik: Veröffentlichen und Fassungen

**Vor jedem Commit, der Skripte, Modelle oder `index.html` ändert: `node tools/fassung.mjs`** (nachsehen: `--pruefen`).

- GitHub Pages lässt Browser jede Datei zehn Minuten zwischenspeichern. Das Werkzeug hängt über die Import-Karte in `v2/index.html` jedem
  Skript seine Prüfsumme an (`main.js?v=…`), damit nach einem Update nie alte und neue Skripte gemischt laufen, und lädt alle parallel vor.
- Beim Öffnen fragt die Seite die Fassung auf dem Server ab. Ist sie neuer als die geladene, lädt sie einmal neu, solange noch niemand spielt.
- Im Mehrspieler vergleichen Host und Mitspieler ihre Fassung und bekommen bei einem Unterschied einen Hinweis: Jeder baut die Karte selbst
  aus dem Seed, verschiedene Fassungen ergeben verschiedene Karten.
- `mathe.js` ersetzt `Math.hypot` durch die einfache Wurzel: schneller und in jedem Browser gleich.
- **Zeichenaufrufe:** `StaticBatch` legt schlichte Stoffe zusammen, die sich nur in der Farbe unterscheiden. Stoffe, die die Welt später
  verändert, brauchen darum ein `userData` (oder eigenen Shader) und bleiben dann für sich. `buendeln(gruppe)` fasst die Teile einer als
  Ganzes bewegten Gruppe zusammen, `spawnAnimated()` macht das bis zum ersten Clip von selbst.
- **Grafikspeicher:** `grafikFrei()` nimmt beim Weltwechsel Bausteine, Figuren und Effekte anderer Ebenen von der Grafikkarte. Jede Ebene mit
  eigenen Gegnereffekten nennt sie in `export const fx`.

## Himmel, Luft und Wetter (`himmel.js`, `luft.js`, `wetter.js`, `stimmungen.js`)

Ein gemeinsames System für Schloss und alle Ebenen; die Zahlen je Stimmung (Himmelsfarben, Sonne, Mond, Wolken, Dunst) stehen in
`stimmungen.js`, die Wetterlagen dort, wo die Welt gebaut wird (`mood1.js`, `mood2.js`, `world3.js`, `mood4.js`, `world5.js`, `glutthron.js`).

- **Himmel:** Sonne mit Strahlenkranz (Frosttag: Halo und Nebensonnen, Herbst: Regenbogen), Mond, fünf Planeten, Milchstraße, Galaxien,
  Sternbilder, Komet, Sternschnuppen, Schwarzes Loch, Sonnenfinsternis, Polarlicht. Kuppel und Schlossfenster zeigen denselben Nachthimmel.
- **Luft:** `luft.js` erweitert den Nebel von three für alle Materialien auf einmal (Dunstfarbe zur Sonne hin, Bodennebel, Wolkenschatten).
  Es muss vor jedem Material geladen sein, deshalb importiert `lader.js` es als Erstes. Auf der Quest rechnet es je Eckpunkt statt je Bildpunkt.
- **Wetter:** jede Sorte (Regen, Schnee, Sand, Laub, Staub, Schwaden, Glut …) ist ein einziger Zeichenaufruf, die Bewegung läuft im Shader.
  Die Dachkarte, ein kleines Höhenbild von oben, hält Innenräume trocken; sie wird nur neu gezeichnet, wenn man rund 11 m weiter ist.
  `mesh.userData.dach = false` nimmt ein Objekt davon aus. Himmelsteile tragen `userData.himmel = true`, dann spiegeln sie sich im Wasser.
- **Todesnebel:** eine wogende Wand je Ebene in eigener Farbe. `view.js` baut sie schon beim Vorwärmen (`baueNebelwand`), sonst hinge das
  Bild, wenn sie aufzieht. Am Boden läuft sie weich aus; wer im Nebel steht, sieht die ferne Wand nur noch als Schemen.
- **Koop:** keine eigenen Nachrichten, jedes Gerät rechnet sein Wetter selbst. „Blitze gedämpft“ gilt auch hier.
- **Ohne Bilder** (`assets/himmel/` fehlt) erscheinen Himmel und Wetter wie früher.
- **Last (Quest-Fassung):** gleich viele Dreiecke wie vorher, 2 bis 20 Aufrufe mehr. Bildzeit auf einem Rechner ohne Grafikkarte: Gewitter
  und Sandsturm rund 15 % mehr, Schneesturm gleich. Wenn es auf der Brille ruckelt, zuerst `n` und `dichte` der Wetteraufrufe senken.

## Wasser

`v2/js/wasser.js` zeichnet alle Gewässer: Teich und Moorlöcher (Ebene 1), zugefrorener See mit aufbrechenden Löchern (2), Pfützen (3), Oase (4). Je Wasser-Objekt ein Zeichenaufruf.

- **Tiefe:** steht je Ecke im Netz und kommt aus dem Gelände. Der Teich hat deshalb ein ebenes Ufer mit Buchten (`layout1.js`), die Oase eine Mulde (`layout4.js`).
- **Spiegelung:** die Umgebung wird einmal rundum aufgenommen, eine Seite je Bild, erst wenn der Spieler in der Nähe ist. Dazu spiegeln sich Sonne oder Mond und die acht nächsten Lichter, auch die Laterne am Steg.
- **Ringe:** Regen, Fische, Enten und watende Spieler. Sie laufen nur auf dem eigenen Gerät und werden im Koop nicht abgeglichen.
- **Eis:** `eisbruch` öffnet ein Loch mit treibenden Schollen, beim Zurücksetzen der Ebene schließt es sich wieder.

## Vorladen und Grafikspeicher

- **Vorladen:** 15 Sekunden nach dem Start einer Ebene holt `v2/js/vorladen.js` die Dateien der nächsten in den Zwischenspeicher des Browsers, gedrosselt und ohne sie auszupacken. Dasselbe passiert mit der am Globus gewählten Ebene. Welche Dateien das sind, steht in `v2/js/vorrat.js`; nach jedem neuen Modellpaket `node tools/vorladen.cjs` laufen lassen, danach `node tools/fassung.mjs`.
- **Reisetafel** (`v2/js/reise.js`): Zwischen Schloss und Ebene steht statt Schwarz das Rundbild der Ebene (dieselben Bilder wie im Museum), davor Name, Schwierigkeit, eine Glasröhre mit dem echten Ladestand und wechselnde Ratschläge (Texte in `RAT`: allgemein, Brille, Browser, Mehrspieler, je Ebene). `index.html` zählt die Bytes je Datei mit (`NETZ`), die Dateigrößen schreibt `fassung.mjs` als `KB` in `vorrat.js`. Danach folgen Weltbau und Shader. Ansehen: `reise.zeige(…)`.
- **Abbruch beim Laden:** Erst wenn 45 Sekunden lang gar keine Daten mehr kommen, gilt eine Ebene als gescheitert und es geht zurück ins Schloss (früher: starr nach 60 Sekunden, was bei langsamem Netz nie gereicht hätte). Was schon da ist, liegt beim nächsten Versuch im Zwischenspeicher.
- **Grafikspeicher:** Beim Weltwechsel nimmt `grafikFrei()` alles von der Grafikkarte, was nicht in der Szene ist. Bilder, die nur in Shader-Zusätzen stecken (Boden, Fels, Wasser), findet es dort nicht; sie melden sich über `weltbilder` in `assets.js` an (`bild()` in `hd.js` tut das von selbst).

## Bosskämpfe in zwei Phasen (Ebenen 1 bis 4)

**Bosse kämpfen allein.** Kein Boss und kein Miniboss hat Wachen oder ruft Gegner herbei; was früher Beschwörung war, ist jetzt ein
Flächenangriff (Eichbarts Urschrei, Morls Schichtglocke, Veshras Kristalleier, Glutring des Phönix). Solange einer im Umkreis von 60 m
kämpft (`sim.bosskampf(x, z)`, mit 6 s Nachlauf, etwa für die Wiedergeburt des Drachen), kommt auch sonst niemand dazu: Lager werden nicht
besetzt, Hinterhalte, Streifen, Wespennester, der Schrein und die Prüfungen an Frostsiegel und Sonnenstein warten. Ein Lager, das deshalb
leer blieb, füllt sich erst wieder, wenn niemand mehr davor steht. Bosse wecken keine Nachbarn und werden nicht mitgeweckt.

Eichbart, Hrimgar, Morl und Kheret kämpfen nach einem gemeinsamen System (`bosskampf.js`, Pläne in `bosse.js`). Zusammen haben sie 69
Angriffe, und **kein Boss teilt sich einen Angriff mit einem anderen**. Die Regeln der besonderen Angriffe stehen in `bossmuster.js`, die
Bilder dazu in `bossbild.js`. Der Strich im Lebensbalken sitzt bei 50 %; beim Durchbrechen folgt die Wende (kurz unverwundbar, Ausbruch
um den Boss herum), danach kommen die Angriffe der Phase 2 dazu. Jeder Flächenangriff kündigt sich am Boden an und füllt sich bis zum
Einschlag, Bodenwellen kann man überspringen, Wände haben markierte Gassen. Die Auswahl richtet sich nach Abstand und Abklingzeit.

**Je schwerer, desto mehr Angriffe.** In jedem Plan steht bei einem Angriff `p` (Phase 1 oder 2) und `s` (ab welcher Schwierigkeit er
dazukommt: 0 Leicht, 1 Mittel, 2 Schwer, 3 Experte; `DIFFS[…].stufe` in `progress.js`). Auf Leicht kennt ein Boss je Phase etwa fünf
Angriffe, auf Experte acht bis zehn. Angriffe, die der Spieler noch nicht gesehen hat, kommen bevorzugt.

| Boss | besondere Angriffe |
|---|---|
| Eichbart | Prankenhieb mit Rückhand, Hammerfäuste (stecken danach fest), Felswurf, Wurzelhieb, Kopfstoß, Rammbaum, Konter, Dreierschlag, Drehhieb, Wurzeltrunk; selten Stampfer, Eichelhagel, stürzender Baum |
| Hrimgar | wachsender Schneeball, Eisring mit Lücke, Frostschrift, Schachbrett aus Eis, Eisbahn, Gletscherwand, Whiteout mit sicheren Feuern |
| Morl | Kettenhaken, Kugelkette, Lunten, Totenhände, Gas, Schichtglocke, Fässer, Laterne, sich gabelnde Erzader, Klopfgeister, Mahlwerk |
| Kheret | Wühlgang, Treibsand, Sonnenball, Domino-Obelisken, Fluchmal, Säbeltanz, Käferstrom, Spiegelstrahl, Rätselkreise, Sonnenuhr |

Bausteine in `bossmuster.js`: `pfad` (beliebiger Weg, der der Reihe nach aufbricht), `feld` (Muster über die ganze Arena), `geh` (frei
bewegliche Dinge, Orte etwa achtmal je Sekunde) und `sog` (Ereignis `sog`: zieht oder schiebt die Spieler sanft, der Kopf bleibt frei).

Es rechnet nur der Gastgeber; Mitspieler bekommen jeden Angriff als Ereignis (`fx`, `k: 'bw'`), den Wechsel als `boss` mit
`st: 'phase'`. Alle Spieler einer Runde brauchen dieselbe Fassung. Zum Prüfen: `sim.boss.kampf.nur = 'sonne'` legt einen Boss auf
einen Angriff fest, `sim.bwLog = (id) => …` meldet jeden Angriff.

Lange Hinweise auf der Tafel vor dem Spieler brechen in mehrere Zeilen um (`banner` in `sternensiegel/control.js`).

## Minibosse (alle Ebenen)

Jede Ebene hat einen Miniboss mit eigenem Lager und neun Angriffen. Kein Angriff kommt bei einem zweiten Gegner vor, auch die einfachen Hiebe
haben je eine eigene Folge. Die Pläne stehen in `minibosse.js`, die besonderen Angriffe in `minimuster.js`; die Bausteine sind dieselben wie bei
den Bossen (`bosskampf.js`, `bossmuster.js`, Bilder in `bosswerk.js`, `bossbild.js` und `minibild.js`).

| Ebene | Miniboss | Lager |
|---|---|---|
| 1 | Grimmhauer, der Dornenkeiler | Schlammsuhle auf einer Wiese in Sichtweite eines Wegs |
| 2 | Hrodgrim, der Frostriese | drittes Siegel |
| 3 | Veshra, die Kristallwitwe | Kristallnest auf dem Hauptweg |
| 4 | Khaz-Ur, der Sandgolem | in der Pyramide des dritten Sonnensteins |
| 5 | Vharok, der Glutritter | Duellplatz auf dem Vorsprung vor dem Tor |

**Mehr Angriffe je Schwierigkeit** (Feld `s` im Plan): auf Leicht fünf (Vharok sechs), auf Mittel sieben, auf Schwer acht, auf Experte alle neun.

| Miniboss | immer | ab Mittel | ab Schwer | nur Experte |
|---|---|---|---|---|
| Grimmhauer | Hauer mit Nachsetzen, Hakenlauf, Sturmlauf, Wühlen, unsichtbare Hufe | Tritt nach hinten, Wurzelfährte | Dornenkranz | Schlammschlacht |
| Hrodgrim | Keulenhieb mit Glatteis, Eisblumen, Brockenwurf, Pendelkeule, Querspalten | Schneeballwirbel, Frosthauch | Lawine | Bauchlandung |
| Veshra | Biss und Rücksprung, Beinstiche, Netzfall, Netzwurf, Kristallnetz | Splittersalve, Eier | Steinreihen | Deckenlauf |
| Khaz-Ur | Faust mit Nachbeben, Sanduhr, Donnerklatscher, Steinfäuste (kehren zurück), Stampflauf | Wirbel, Strahl | Graben | Sandrutsch |
| Vharok | brennender Schnitt, Dreierschlag, Flammenkreuz, Absprung mit Mine, Blitzhieb, Glutkette | Klingenrad | Klingenwacht | Umgehung |

- **Klingenwacht:** Vharok pariert 2,6 Sekunden lang. Jeder Treffer in dieser Zeit kommt als Fächer aus Glutkugeln zurück; wer wartet, ist sicher.
- **Wurzelfährte:** Kreise entstehen dort, wo ein Spieler gerade gelaufen ist. Wer steht, bekommt höchstens etwa jede Sekunde einen neuen.
- **Lawine:** neun Bahnen, sieben Kugeln; zwei Bahnen bleiben immer frei.
- **Eine Phase:** kleinerer Lebensbalken in Silber ohne Strich, Schrei und Ansage beim ersten Anblick, dann alle zwei bis drei Sekunden ein
  Angriff. Jede Gefahrenfläche kündigt sich am Boden an.
- **Zäh wie ein Boss:** Betäuben, Fesseln und Wegstoßen wirken nicht, Verlangsamen schon. Grimmhauer ist gut zwei Sekunden benommen, wenn er im
  Sturmlauf gegen einen Baum oder Fels rennt.
- **Leine:** Wer wegläuft, wird nur bis zu einer Grenze verfolgt; danach kehrt der Miniboss heim und heilt sich.
- **Beute:** drei Haufen Münzen, eine Zauberrolle mit besserer Chance (sonst Münzen), Heil- und Manatrank.
- **Karten:** Suhle und Kristallnest entstehen im Layout. Auf kurzen Wegen in der Mine liegt das Nest zwischen zwei Gruppen, damit Veshra auf
  keiner Karte fehlt.
- **Zum Prüfen:** `sim.enemies.find(e => e.def.mini).kampf.nur = 'sturm'` legt einen Miniboss auf einen Angriff fest.

## Sternenwerk: plastische Oberfläche

`v2/js/sternenwerk.js` stellt jede Zeichenfläche (`CanvasPanel` mit `werk: true`) in den Raum: Rahmen, Knöpfe, Siegel, Steine und Röhren sind
Körper, Schrift und Zeichen bleiben gezeichnet. `atelier.js` und `control.js` melden ihre Teile dafür an `g.werk`. Neue Tafeln, die die
Werkzeuge aus `ui.js` und `board.js` benutzen, bekommen das von selbst. `v2/js/anzeigen.js` enthält Armschiene, Ansage-Schwingen,
Lebensbalken und Zeigerstern.

- Zeigen und Drücken rechnet der Shader, die Tafel wird dafür nicht neu gemalt.
- Ansagen brechen lange Sätze um (`umbruch()` in `control.js`), auch zwischen den Schwingen.
- Ein Musterbalken bleibt dauerhaft bestehen (`balkenMuster()` in `view.js`), damit der Shader des Namensschilds schon übersetzt ist, wenn ein Boss erscheint.
- Leben, Ausdauer, Mana und Zauber stehen nur im Zauberbuch in der linken Hand, in der Brille und am PC. Es ist zu, bis der linke Abzug (PC: Taste F) es öffnet; noch einmal drücken
  schließt es, ein Ebenenwechsel auch. Am PC blättert das Mausrad durch die Kapitel. Die Armschiene ist nur noch Ersatz, falls das Buchmodell fehlt.

**Figuren am Hang** (`gefaelle()`, `neige()` in `view.js`): Vierbeiner, Krabbler und Schlangen legen sich in die Neigung des Bodens, Aufrechte,
Flieger und Bosse bleiben gerade. Besiegte Körper und die runden Schatten folgen immer dem Boden. `LIEGT` senkt Figuren, die am Ende ihrer
Sterbebewegung nur auf Schwanz, Zunge oder Schere auflägen; `look.sinkt` lässt Schwebende wie die Frostlaterne zu Boden fallen.

## Weltenkarte und Runenkodex

**Karte** (`holomap.js`, `karteninhalt.js`): zeigt die gespielte Ebene als lebende Miniatur. Während des Aufbaus einer Welt merkt sich
`GESETZT` in `assets.js` jedes gesetzte Bauteil, `karteninhalt(L)` baut daraus einmal je Karte das kleine Land. `ladeKarte(id, leicht)`
hält immer nur die Miniaturen einer Ebene. `beginLevel` baut die Karte hinter der Schwarzblende (`holoMap.bereite(L)`), damit ihre
Shader mit vorgewärmt werden. Die Kampfarenen der Ebenen 1, 2, 3 und 5 hängt `mitArena` an das Netz der Ebene (`assets/arena/a<N>_karte.bin`, gebaut von
`tools/arena/karte.mjs`: Bausteine und gemalter Boden mit Farben und Glut in den Ecken); die Halle der Ebene 4 liegt in der Pyramide. Im Ring laufen Himmelsrichtungen und Nebeluhr, das Schild nennt Zeit und Entfernung zum Ziel oder den Ort,
auf den der Zauberstab zeigt.

**Buch** (`kodex.js`, Anbindung in `herzblatt.js`): drei Kapitel, gewählt durch Antippen der Lesezeichen mit der Zauberstabspitze.
Kapitel 1 Zauber und Zustand, Kapitel 2 Ziel, nahe Orte und die Miniatur der Ebene (im Schloss: Fortschritt), Kapitel 3 Zauberkunde.
Mitspieler sehen das Buch mit Kapitel 1. Der Text für Kapitel 2 kommt aus `buchInfo()` in `main.js`.

**Bewuchs in Nestern** (`wiese.js`, benutzt in `layout1.js`): Halme, Blumen und Kleinpflanzen stehen nicht gleichmäßig verstreut, sondern in Nestern
sowie am Fuß von Stämmen, Felsen, Zäunen und Mauern; dazu Säume an Hauswänden und Wegrändern. `world1.js` setzt um jeden Halm nahe beim
Spieler vier bis fünf junge Büschel (60 Dreiecke je Büschel auf der Quest). `Streuwerk` in `cells.js` sortiert Instanzen in Felder von 8 m,
sodass je Bild nur die nähere Umgebung geprüft wird.

**Schneedünen** (`L.duenen` in `layout2.js`): vom Wind geformte Wellen gehören im Frosttal zur Geländehöhe (`heightAt`), nicht zu den Modellen. Wege, Orte, See,
Spalte, Startplatz und Talrand bleiben glatt. `world2.js` malt ihre Schattenseite in die Bodentextur. Gräser und Farne stehen in Inseln und am Fuß von Bäumen und Felsen.

**Sand in der Farbe des Bodens** (`SANDTON` in `duenenglanz.js`): Verwehungen, Haufen und Sockel der Wüstenmodelle liegen im Atlas auf einem eigenen Streifen. Der Shader färbt
ihn mit dem Sandton der jeweiligen Stimmung (`world4.js`), Treibsand hebt sich als Gefahr weiterhin ab. Stoffe mit demselben Zusatz (`userData.sippe`) werden weiter
zusammengefasst. Trockenes Dünengras (`WH_Halme1/2`, 75 Dreiecke, im Code gebaut) wächst an Felsen, Säulen, Pyramiden, Wegen und in Inseln (`wiese.js`).

## Runenmagier: Blick und Gesten

- `blick.js` führt Augen, Lider und Kopf. Beide Augen zielen auf denselben Punkt (höchstens 1,6° nach innen), der Kopf folgt später. Ablauf je Bild: `vor()`, Mischer, `merke()`, `nach(dt, ziel)`.
- `mages.js` setzt Figur, Farbbild und Schmuck des Skins zusammen und gibt Farbbilder frei, die niemand mehr trägt (die letzten vier bleiben für schnelles Zurückblättern).
- `haendler.js`: Mirko winkt beim Betreten des Ladens, redet, zeigt auf Ware und freut sich nach einem Kauf. Puppe und Spiegelbild schauen dich ebenfalls an.
- Gefallene Mitspieler spielen die Bewegung `Fallen`, statt steif umzukippen.

**Gänge im Höllenschlund** (`layout5.js`, Listen `gangSchmuck`, `gangGlut`, `gangLicht`): Jede Ecke hat einen eigenen Blickfang (Fahne, Glutkristall, Dracheneier, Schlot, Siegel),
dazwischen stehen Gruppen an den Wänden, an der Decke hängen Seelenkäfige, Zapfen und Ketten. Die Mitte bleibt mindestens 2,4 m frei, größere Stücke haben eine Kollision.
`gangGlut` lässt die Fugen des Bodens glühen, `gangLicht` kommt in die Lichtkarte. Beide Fassungen der Halle (`glutthron.js`, `world5.js`) lesen dieselben Listen.
`gangsicht()` in `glutthron.js` zeichnet von den Gängen aus nur, was man dort sehen kann, und umgekehrt; das hält Startraum und Gänge auf der Quest unter 180.000 Dreiecken.

**Böden im Höllenschlund** (`glutthron.js`): Der Boden liest die Lichtkarte `uLicht` ein zweites Mal und hellt sich unter Fackeln, Feuerschalen und
Lavafällen auf. Alles, was `fest(…)` auf den Boden stellt und in `WIRFT` steht, bekommt automatisch einen weichen Kontaktschatten nach den Maßen des Modells.

**Licht in der Kohlemine** (`layout3.js`, „Scheine und dunkle Strecken“): Jeder versteckte Lichtschein merkt sich seine Quelle (Pilze, Kristalle, Kerzen, Erz). Versetzt das Aufräumen die Quelle,
wandert der Schein mit; fällt sie weg, erlischt er. Danach sucht der Aufbau Strecken, in die über mehr als 3,6 m kein Licht fällt, und stellt dort eine kleine Lichtinsel an den Stoß
(Grablichter, Rastplatz, Pilzwinkel oder Kristalle; nie zweimal dieselbe hintereinander, nur Kleinteile ohne Kollision). Die losen Tropfsteine der Falle enden über 2 m.

**Stuben im Offenen Grasland** (`stuben.js` = Daten, `stubenwerk.js` = Zeichnen): Jedes Haus hat andere Bewohner. h1 und h3: Gelehrte, Familie, Handwerk oder Schneiderei (nie zweimal dasselbe);
h2: Kräuterkunde oder Sternkunde; h4: Hof; h5: Jägerhütte. Die Auswahl hängt am Seed, nutzt aber einen eigenen Zufall: Wege, Gegner und Truhen bleiben gleich.
Kamin und Rauchfang führen zum Schornstein des Hausmodells. Die Fenster zeigen innen eine gemalte Aussicht passend zur Stimmung, bei Sonne oder Mond liegen Lichtflecken auf den Dielen.
Sichtprüfung in beide Richtungen: von außen wird die Einrichtung nur gezeichnet, soweit die Tür sie freigibt; von innen (`draussen`) die Landschaft nur, soweit sie durch die Tür zu sehen ist
(Quest im Haus: rund 180.000 bis 290.000 statt 380.000 bis 440.000 Dreiecke).
Dasselbe gilt in den Wachtürmen (`L.towers`): Sicht nach draußen nur durch die Tür, oben gar nicht (die Fenster sind verglast).

### Spuren im Boden (`spuren.js`)

Grasland, Frosttal und Wüste tragen Spuren ihrer Bewohner: Fuchs, Hase und Hirsch ziehen durch den Schnee, Wölfe streifen um ihre
Lager, hinter dem Schlitten liegen Kufenrillen; im Sand laufen Schlangenrillen, Käferspuren, Schakalpfoten und nackte Füße rund um
die Mumienlager; auf den Wegen aller drei Ebenen wechseln sich Stiefelabdrücke ab, im Grasland dazu Wagenrillen und Hufe. Alle
Abdrücke einer Ebene sind ein einziges Netz mit einem Zeichenaufruf und einem kleinen, gezeichneten Höhenbild; ab etwa 20 Metern
blenden sie aus. Sie haben einen eigenen Zufall (`L.seed`), ändern also nichts an der übrigen Karte.

Dasselbe Netz trägt die **Kontaktschatten**: Unter Kisten, Loren, Türstöcken, Tischen, Säulen, Grabsteinen, Zelten und allem anderen,
was am Boden steht, liegt ein weicher dunkler Fleck in der Größe der Standfläche (`Spuren.schatten`, die Liste der Modelle heißt je
Welt `WIRFT`). So steht alles sichtbar auf dem Boden, auch wo kein Schattenwurf hinreicht: in Mine, Schloss, Frosttal, Burghof und Wüste.

**Grasland:** Kisten, Fässer, Bänke, Karren, Laternenpfosten und Statuen auf der Wiese werfen dieselben Kontaktschatten (`WIRFT` in `world1.js`, Teil des Spuren-Netzes, kein eigener Zeichenaufruf). Das Lager des Orks hat festgetretene Erde, Asche um das Feuer, eine Werkecke, ein Sonnendach und Laternen am Eingang (Ende von `layout1.js`, ohne Kartenzufall); die Kampffläche in der Mitte bleibt frei.

### Gemalte Bodenkarten (`bodenbild.js`)

Wiese, Schnee und Sand sind je ein Bild von 2048 × 2048 Punkten, dazu kommt die Feinstruktur im Shader. Damit man aus der Nähe keine Pinselränder sieht, laufen die
Farbflecken ineinander (`verwischen`), Wegränder fransen mit Büscheln in Bodenfarbe aus (`fransen`), und Wege, die nirgends einmünden, enden in einem Trampelfleck
statt in einer runden Kappe (`wegenden`). Um die Pyramiden weht Sand über den Rand des Pflasters. Alles passiert beim Aufbau der Ebene, im Spiel kostet es nichts.

### Lichthöfe (`lichthof.js`)

Echte Punktlichter beleuchten nur die nächste Umgebung des Spielers. Damit eine Laterne auch aus der Ferne ihren Platz im Schnee oder Sand
erhellt, liegt unter jeder Laterne, Feuerschale, Fackel und jedem Lagerfeuer ein weicher Lichtkreis, der dem Gelände folgt und bei
offenem Feuer leise flackert. Alle Kreise einer Ebene sind ein Netz mit einem Zeichenaufruf; die Stärke richtet sich nach der Stimmung
(nachts kräftig, bei Tag nur ein Hauch). Das Grasland malt seine Lichtpfützen in die Bodentextur, der Höllenschlund in seine Lichtkarte.

### Kammern der Pyramiden (`kammern.js` = Daten, `kammerwerk.js` = Zeichnen)

Die drei Pyramiden mit Sonnenstein sind je Run ein **Sonnentempel** (Mosaik, Glutbecken, Gong, Banner), eine **Schreiberkammer** (Schriftrollenregale,
Pulte, Totenbücher, Sitzteppiche, rieselnder Sand) und ein **Lotusgarten** (Quellbecken, Palmen, Papyrus, hängende Wurzeln); welche welche ist, würfelt der
Seed. Schatz- und Grabkammer sowie die Thronhalle haben Läufer, Grabbeigaben und Verwehungen in den Ecken. Unter allen Möbeln und am Fuß der Wände liegen weiche
Schatten (`Spuren.schatten`, `Spuren.kante`), im Staub Abdrücke nackter Füße. Die Eingangsgänge haben eine bemalte Sternendecke.
Sichtprüfung in beide Richtungen (`kammersicht`): in einer Halle wird von der Wüste nur gezeichnet, was durch das Tor zu sehen ist, und umgekehrt
(Quest in den Kammern: im Mittel rund 140.000 bis 160.000 statt 207.000 Dreiecke).

## Zauberstab in der Hand (`staebe.js`, `spur.js`)

Der Stab hat vier Bewegungen: ruhen, zeichnen, geladen, wirken. Der Anhänger schwingt als Doppelpendel in Weltkoordinaten und wird nur neu gebaut, wenn er wechselt
(`rig.setWand` läuft auch bei jedem Erfolg). Die Leuchtspur hängt von Anfang an unsichtbar in der Szene, damit `warm.js` ihre Shader hinter der Schwarzblende übersetzt.
Rastet eine Rune ein, wird sie zum Siegel an der Stabspitze. Direkt vor den Augen gibt es nur feine Funken (`Casting.stieben`): große Glutpunkte verdeckten dort das Ziel.
Die Erkennung der Runen ist davon unberührt, sie misst weiter allein die Bahn der Stabspitze.

## Beute, Hände und Leib (`beute.js`, `haende.js`, `leib.js`)

**Beute** springt heraus, schwebt und fliegt beim Einsammeln im Bogen zur Brust des nächsten Spielers. Alle Stücke einer Art teilen sich Netz und Stoffe.
Die Hüllkugeln werden beim Laden einmal aus der Ruhelage gerechnet (`huellen`), damit nur gezeichnet wird, was im Bild ist. `ladeBeute` gehört zum Laden der
Ebene, die Stücke sind also vor der Schwarzblende da. Lichtsäulen werden schmal, sobald man herantritt.

**Hände:** Der rechte Handschuh hängt am Zauberstab, der linke am Griff (VR) oder unter der Armschiene (Browser). Haltungen: Ruhe, Stab, Buch, Flasche, Faust.
Die Farben kommen aus der Verkleidung (`rig.kleid`).
Jedes Fingerglied folgt der Haltung an einer eigenen Feder (`federn` in `haende.js`): Der Zeigefinger ist flink, der kleine Finger träge, Auslöser und Griff
beugen die Finger stufenlos (`tasten`), beim Zaubern springen sie kurz auf (`stoss`), beim Blättern gibt der Daumen die Seite frei (`heb`).

**Tore, Portale und Truhen:** `tore.js` enthält die Auftritte (`haintor`, `eissperre`, `minentor`, `schlossherz`, `sonnentor`, `portalauftritt`, `aufstieg`),
jeder mit `auf()`, `zu()` und `update(dt, t, fx)`; die Welten rufen sie aus `onObj` und setzen sie in `reset` zurück. Das ist nur Bild: Durchgänge gibt die `Sim`
wie bisher sofort frei. `bruch.js` zerlegt ein Modell in Stücke und lässt sie fallen, je Stoff ein einziger Zeichenaufruf. `truhen.js` verwaltet alle Truhen
einer Karte (`neu`, `update`): Rütteln in der Nähe, Deckel an der Feder, Goldregen; höchstens zwei Auftritte zugleich.

**Ziele und Fallen:** `ziele.js` zeichnet Frostsiegel, Sonnensteine und den Waldschrein (`laden(i, p)`, dann Bersten oder Erwachen), `fallen.js` Fangeisen,
Wespennester, dünnes Eis, Geysire, Eiszapfen, Tropfsteine, Steinschlag und Speere. Beide hängen an den vorhandenen Ereignissen der `Sim`, `zu()` stellt alles
auf Anfang. Die Speere brauchen kein Ereignis: Sie stoßen zu, sobald ein Kopf über der Platte ist, auch der eines Mitspielers. Dafür reicht `main.js` die
Mitspieler als fünften Wert an `world.update(dt, t, kam, fx, andere)`. Wer `world.update` umhüllt (`dunst.js`, `fauna.js`, `lebenswelt.js`), muss ihn weitergeben.

**Was einbricht, zerbricht (`einsturz.js`):** `schachtbohlen` (morsche Bohlen, Ebene 3), `lorenbruch` (Lore springt aus dem Gleis, verliert Erz und zwei Räder), `beilwind` (Luftzug des

**Schwere Einschläge (`wucht.js`):** `thud` und `roar` laufen über `registerFx` (angemeldet in `level1.js`, gilt für alle Ebenen); die alten Zweige in `view.js` sind nur noch Rückfall. Jede Ebene hat ihren eigenen Untergrund (`BODEN`: Erde, Schnee, Fels, Sand, Basalt mit Glut), auf dem Pflaster der Boss-Arenen gilt `STEIN`. Vier Plätze werden reihum benutzt, alle Bahnen rechnet die Grafikkarte aus Beginn und Ort (`RFT`). `wuchtVorlegen(view)` legt alles beim Betreten der Ebene an, damit der Vorwärmer die Shader übersetzt und der erste Einschlag nicht ruckelt.

**Ausbruch der Drachenarena (`ausbruch.js`):** Bei `l3phase` mit Stufe über 0 schießen Lavafontänen rings um die Plattform hoch (Brille 8, PC 12), eine Glutwelle läuft durch die Runen (`WELLE` in `arenen.js`) und in den Augen des Schädels brennt Feuer. `l3phase` 0 und `l3portal` beenden es, `reset()` räumt sofort auf. Nur Bild und Klang, alles außerhalb der begehbaren Fläche.

**Schwarzes Eisen (`grund` in `lichtstimmung`, `bauten.js`):** hebt fast schwarze Farben auf einen gehämmerten Grundton, damit Eisen und verkohltes Holz der Festung in Ebene 5 nicht zu reinen schwarzen Flächen werden.

**Auftritte (`auftritt.js`):** Wer mitten im Spiel dazukommt (Hinterhalt, Schrein- und Siegelwellen, Nest, Streuner), bricht aus Dornenranken (Ebene 1), Eisdornen (Ebene 2) oder Sand (Ebene 4) hervor, Flieger verdichten sich aus Laub, Flocken oder Sand. Unter Mumien, Skorpionen und Skeletten reißt der Boden auf. Wer den Spieler bemerkt, schreckt 0,5 s auf. Nur Bild am Modell unter `v.root`, nach 0,95 s wieder in Ruhelage; Bosse und Minibosse sind ausgenommen. Spielt ab 3 s nach dem Start und bis 24 m Entfernung.

**Wiederbeleben (`wiederkehr.js`):** Runenkreis, Seele, Lichtfäden und Lichtsäule für Gefallene im Koop. `mpUpdate` übergibt die Orte aller Spieler, jeder rechnet den Fortschritt aus denselben Abständen (2,4 m, 3 s) wie der Host. Der Host entscheidet, es gibt keine eigenen Netznachrichten.

**Durchlicht im Laub (`blattstoff` in `hd.js`):** Stoffe mit `Leaves` im Namen lassen das erste Richtungslicht schwach durchscheinen, am stärksten gegen die Sonne gesehen. Kronen von unten und Tannen auf der Schattenseite sind dadurch nicht mehr fast schwarz. Kostet keine zusätzlichen Zeichenbefehle und gilt für jede Stimmung in deren Lichtfarbe.
Pendelbeils) und `sternensturz` (Sternenplatte im Sonnentempel, Ebene 4). Die Stücke schneidet `bruch.js` aus den vorhandenen Modellen, und zwar vorher: Bohlen ab 12 m Abstand, die
Sternenplatte beim Öffnen des Tors. Ausgelöst wird weiter in der Simulation, `zu()` setzt alles zurück. `fallen.js` hat dazu `pfeilfallen` (Ebene 1) und `druckplatten` (Pfeilgang, Ebene 4).

**Leib:** Robe und Gürtel werden nur beim Blick nach unten gezeichnet. Die Tränke hängen an festen Haltern (`leib.halter`), Heiltränke links, Manatränke rechts,
Greifradius 0,2 m. `b.da` sagt, ob ein Trank vorhanden ist, `b.g.visible` nur, ob er gerade gezeichnet wird.

**Schutzhüllen** haben eigene Leuchtwerte je Spieler (`Fundstueck` mit `eigen`): Die eigene Hülle leuchtet kurz auf und wird dann schwach, damit Ziel und Rune zu
sehen bleiben. In der letzten Sekunde pulsiert sie.

## Lebendige Welten (`lebensplan.js`, `lebenswelt.js`)

`lebensplan.js` rechnet nur: Welche Stücke stehen wo (aus der fertigen Karte, mit eigenem Zufall, damit die Karten selbst gleich bleiben). `lebenswelt.js` lädt
Baukästen und Tiere und bewegt sie. Alles ist Kulisse; der Gastgeber muss nichts davon verschicken, weil alle dieselbe Karte und denselben Plan rechnen.

- Schloss: Standuhr mit Eule, Harfe, Zauberschach, Grammophon, Schaukelstuhl, Aquarium, Alraunen, Blumenampeln, Katze und Eule. Wo was steht, sagt `schlossplan.js` (Liste `moebel` je Raum).
- Grasland: Windmühle, Pilzhaus, Ballon, Obstwiese, Picknick, Bienenkörbe, Kaninchenbau. Frosttal: Iglu-Lager mit Pinguinen, Blockhütte, Schneeburg, Schmucktanne.
- Mine: sieben Seitengrotten (`L.grotten` in `layout3.js`) mit je einem Schaustück. Wüste: Schiff, Riesenhand, Teeplatz, Töpferei, Kakteen. Höllenschlund: Drachenbrunnen, Drachennest, Basaltinseln in der Lava.
- Was auf dem Boden steht, gehört in die Liste `WIRFT` der jeweiligen Welt, sonst fehlt der Kontaktschatten und es wirkt aufgesetzt.

**Rauch und Licht der Bauten**
- `dunst.js` zeichnet den weichen Rauch und Staub (Schornsteine, Kochtöpfe, Weihrauch, Quellen, Sandfälle): je Ebene ein Zeichenaufruf mit den fünf nächsten Quellen aus der Tabelle `QUELLEN`, je Stimmung getönt (`TOENUNG`). Die festen Dampfkügelchen der Modelle werden beim Laden übersprungen (`KUGELDAMPF` in `assets.js`).
- `LEUCHTET` in `lebensplan.js` führt die Lampen und Fenster der Bauten im Frosttal und in der Wüste: Lage im Modell, Stärke und ob eine Lichtkugel dazugehört. `nurSchein` beleuchtet nur die Umgebung.
- Im Grasland macht `cozy1.js` dasselbe für Pilzhäuser, Windmühle, Ballon und die Fackeln der Wachtürme. Pilzhäuser und Windmühle haben ein eigenes Scheibenglas (`warmeScheiben`), die Frostlaternen auch (`laternenglas` in `world2.js`); beide leuchten nur bei Dunkelheit kräftig.
- Lichtpunkte immer auf die Lampe im Modell setzen, nicht auf den Fuß des Pfostens; am Lagerfeuer genügt eine Lichtkugel in der Flamme.

## Prunk-Skins

Jeder kaufbare Skin (Platz 2 bis 6, also 50 Stück) ist eine eigene Figur mit eigenem Gewand, Stab, Flügeln, Schweifen oder Begleitern und zehn eigenen Bewegungen. Die zehn Grundlooks bleiben die Runenmagier. Preise, Schlüssel und Spielstände sind unverändert: Wer einen Skin schon hatte, bekommt die neue Figur.
- `prunkdaten.js`: Titel, Text, Farben und Effekte je Skin (erzeugt). `prunk.js`: Stoff (Randlicht, Glut, Schillern), Auftritt in der Lichtsäule, Bodenkreis, Teilchen, Laufspur und Stoß aus der Stabspitze beim Zaubern. Zwei Zeichenaufrufe je Figur.
- `mages.js` lädt `assets/magier/prunk/<Figur>_<Skin>.glb` (Quest: `_mobil`). Fehlt eine Datei, kommt der Runenmagier mit dem Schmuck dieses Platzes, danach das alte Modell aus `assets/mages/`.
- Skin-Laden und Spiegel zeigen Bildkarten (`Karten.webp`, Reihenfolge wie `SKINS`, fünf je Zeile) mit Stufe (Selten, Episch, Mythisch, Legendär, Göttlich) und Preis; die Puppe führt Auftritt, Pose und Zauber vor.
- Eigene Sicht: Bodenkreis und Laufspur des eigenen Skins, abschaltbar unter Einstellungen → Effekte → Skin-Aura. Mitspieler sehen sie immer. Kein neues Netzfeld. Beim Sieg jubeln die Mitspieler.
- **Beine und Gewand** (`saum.js`): Beinteile, die in Ruhe rundum vom Gewand verdeckt sind, werden beim Laden weggelassen (Tabelle `SAUM`, unbekannte Modelle werden gemessen). `stimmeAb()` gleicht die Bewegungen einmal ab: Der Oberkörper neigt sich vor, die Beine hängen aber nicht an ihm, darum schwingt das Gewand jetzt weit genug mit und die Beine stehen enger. Vorher stachen beim Laufen Knie durch fast jede Robe, auch bei den alten Figuren.
- Modelle nicht mit gltf-transform bearbeiten: Blick, Arme und Effekte suchen Knochen über ihre Namen.

## Arme und Gesten

**Mitspieler** (`v2/js/arme.js`, eingebunden in `mages.js` und `updateAvatars`):
- Hängen die Hände entspannt, läuft die fertige Bewegung der Figur. Hebt jemand die Hand oder zeichnet, übernimmt fließend eine Armführung mit Schulter, Ellbogen und Handgelenk. Hände, Ellbogen und Stab weichen Körper, Bart und Hut aus (der Umriss wird je Modell einmal gemessen, neue Skins und Figuren brauchen nichts Eigenes).
- Der Stab steht meist aufrecht, neigt sich beim Zeichnen zum Ziel und glüht an der Spitze. Zauber werden mit Armen und Oberkörper geworfen, die Beine laufen weiter. Die Leuchtkugel weicht dem offenen Buch und der winkenden Hand; das Buch liegt in der Hand der Figur.
- Browser-Spieler halten den Stab nur beim Zeichnen hoch; die Hand folgt dann ihrer Maus.
- Der Körper folgt dem Kopf erst bei deutlicher Drehung oder beim Laufen und dreht sich beim Seitwärtsgehen halb mit. Die Schrittgeschwindigkeit passt zum Tempo, rückwärts läuft die Bewegung rückwärts.
- Netz: Jede Lage trägt die Uhr des Absenders. `Verlauf` spielt sie mit kleinem Puffer (60–340 ms, je nach Leitung) rund ab, sortiert Nachzügler ein und lässt Lücken weich ausklingen. Clients senden 20-mal, der Host verteilt 15-mal je Sekunde.

**Eigene Arme** (`leib.js`, `haende.js`, `rig.js`):
- Der Ellbogen wird aus Schulter, Ober- und Unterarm berechnet, im Raum des Körpers statt des Kopfes. Beim Umsehen bleiben die Arme deshalb, wo sie sind. Knickt das Handgelenk stark, weicht der Ellbogen aus; kein Gelenk dreht schneller als ein echter Arm.
- Der Oberkörper richtet sich nach Kopf und Händen; Snap-Turn dreht ihn sofort mit. Die Oberarme sind immer da, ihr Bündchen liegt am Ellbogen an.
- Browser: Hände atmen, schwingen beim Laufen, ziehen beim Umsehen leicht nach, folgen beim Zeichnen der Maus und stoßen beim Zaubern nach vorn.

## Dash, Menü und Wegmale

**Dash (`dash.js`, `rig.dash`).** B am rechten Controller (Browser: C) macht einen Satz von 4,6 m in 0,27 s in Laufrichtung; wer steht, springt in
Blickrichtung. Während des Dashs und 0,16 s danach zählt kein Treffer („Ausgewichen!“). Kosten: 15 Ausdauer, danach 1,1 s Pause (ein leiser Tick in der
Hand sagt, dass er wieder bereit ist). Die Strecke wird in 14-cm-Schritten mit Kollision gerechnet: keine Wand wird durchtunnelt, vor steilen Stufen
endet der Dash, Schluchten lassen sich damit überwinden. Treffer kommen bei jedem Spieler selbst an, deshalb gilt die Unverwundbarkeit auch im Koop ohne
Verzögerung. In der Haltung reist Bit 32 mit: Mitspieler sehen den Windschweif und hören den Dash.

**Ein Menü (`settings.js`).** Pause und Einstellungen sind eine Tafel (X, im Browser Esc oder O). Der Reiter „Spiel“ zeigt Ebene, Ziel, Zeit, Nebel und Münzen
und die Knöpfe Weiterspielen, Ich stecke fest, Zauberliste, Weltenkarte, Zurück ins Schloss, Lobby verlassen, Zum Hauptmenü. Was den Ausflug beendet, fragt
erst nach (zweiter Druck innerhalb von 5 s). „Ich stecke fest“ setzt auf den nächsten freien Platz; wer es bald darauf an derselben Stelle wieder drückt,
kommt an den Anfang der Ebene. Auf „Spiel“ klingt die Pausenmusik, auf den anderen Reitern die der Ebene.

**Wegmale (`wegmale.js`).** Die Aufgaben vor dem Bosstor stehen groß auf der Weltenkarte: die drei Frostsiegel als blaue Lichtsäulen, die drei Sonnensteine als
orange Säulen über ihren Pyramiden. Der Ring am Fuß zeigt den Ladestand, ein Haken heißt erledigt. Solange eines offen ist, zeigen Kartenring und Schild
dorthin („Frostsiegel 84 m · 1/3“), danach wieder zum Ziel. Alles zusammen ist ein Zeichenaufruf.

**Abklingzeiten im Buch (`kodex.js`).** Lädt ein Zauber nach, wird seine Rune dunkel, der Ring füllt sich und die restlichen Sekunden stehen groß darüber (Kapitel 1
und 3). Unter dem Namen steht neben den Kosten die volle Abklingzeit, mit allen gekauften Verbesserungen. Die Zahlen sind Instanzen aus einem Zahlenbild, es wird
kein Bild hochgeladen, wenn sie sich ändern.

**Mitspieler: echter Stab, freie Arme (`mitstab.js`, `arme.js`).** Die Figur eines Mitspielers hält seinen wirklich ausgerüsteten Zauberstab samt Anhänger
(Kennungen `stab`, `anh`, `spur` kommen mit dem Aussehen aus der Lobby); der gemalte Stab der Figur verschwindet dafür. Er zeigt genau dorthin, wohin der
Mitspieler zeigt, spielt Ruhe, Zeichnen, Laden und Stoß wie der eigene, zieht beim Zeichnen seine Leuchtspur in die Luft, wird beim Einrasten zum Siegel
und beim Wirken fliegt es los. Zustand (0 Ruhe, 1 Zeichnen, 2 eingerastet), Zauberfarbe und Oberseite des Stabs stehen in der Haltung ab Stelle 35; der
Zustand wartet auf die Abspielzeit des Verlaufs, sonst risse die Spur ab, bevor die Hand ankommt. Echt verfolgte Hände (`frei`) gelten immer, auch tief
unten, ohne Dämpfung und ohne Winkelgrenze des Stabs. Haltungen gehen 30-mal je Sekunde hinaus (Host: `ps` zwischen den Schnappschüssen).

## XP und Skilltree

**XP (`erfahrung.js`).** Jeder Gegner gibt XP nach Leben und Schaden seiner Art (`xpWert`), Minibosse, Bosse und Truhen geben mehr. Die XP eines Runs gehören der
ganzen Gruppe: Der Host zählt (`gibXP`), jeder steigt im selben Moment auf. Funken fliegen vom Gegner zum Spieler, ein Balken zeigt den Stand kurz an und verschwindet
wieder. Beim Aufstieg läuft eine Lichtsäule um die Spieler.

**Skilltree (`faehigkeiten.js`, `skilltree.js`).** Jede Stufe gibt einen Punkt. Jeder Spieler verteilt seine Punkte selbst, nur die XP sind geteilt. Der Baum hat 82
Knoten mit zusammen 220 Punkten in fünf Zweigen: Leben, Schaden, Mana, Ausdauer, Rüstung. Jeder Zweig teilt sich in Äste mit Kernfähigkeiten und endet in
Meisterschaften; Brücken verbinden benachbarte Zweige. Y öffnet ihn als Hologramm, mit dem Stab zeigt man auf einen Knoten und lernt ihn mit dem Abzug. Der Baum gilt für einen
Run und bleibt beim Weiterlaufen in die nächste Ebene erhalten, danach beginnt er wieder leer. Mitspieler melden ihre Werte dem Host (`sk`), damit ihr Schaden stimmt.

## Flugbesen

**Fund (`besen.js`, `besenfund.js`).** Jede Truhe würfelt einmal: gewöhnlich 10 %, selten 7 %, episch 4 %, legendär 1 %, mythisch 0,5 %, göttlich 0,1 %. Der Besen
schwebt in einer Lichtsäule in der Farbe seines Rangs; jeder Mitspieler darf ihn einmal aufheben. Damit ist er für immer freigeschaltet (`profile.besen`), ein doppelter
Fund bringt Münzen. Je seltener, desto schneller: 8, 9,5, 11,5, 14, 17 und 21 m/s.

**Fliegen (`fliegen.js`, `flugkarte.js`).** Linker Griff steigt auf, am Boden steigt derselbe Griff wieder ab. Linker Stick fliegt in Blickrichtung, rechter Stick steigt und
sinkt, gedrückter linker Stick gibt Schub. Draußen rechnet `flugkarte.js` beim Laden eine Höhenkarte (Blick von oben, 0,5 m) aus der fertigen Welt: Man fliegt über
Dächer und Bäume, stößt aber nicht hindurch. Unter Tage gelten die Wände bis zur Decke. Bossarenen sind gesperrt (`flugSperren`), im Nebelkampf ebenso. Zaubern geht im
Flug wie am Boden. Wer hoch genug fliegt, wird von Nahkampf und Bodenfallen nicht getroffen, von Geschossen und vom Nebel schon.

**Mitspieler.** Haltung und Besen kommen mit dem Aussehen (`besen: [Rang, Skin]`) und einem Bit in der Haltung; `Mitbesen` zeigt den Besen, `MageFigure.reite` setzt die Figur
in den Sattel, Robe und Umhang wehen im Fahrtwind.

**Besensaal (`besensaal.js`).** Raum auf der Empore des Schlosses. Sechs Schaustücke an den Seiten (nicht gefundene nur als Umriss), in der Mitte fliegt der eigene Magier den
gewählten Besen vor. Bei Windhild gibt es je Besen zehn Skins gegen Münzen, aber nur für Besen, die man schon gefunden hat.

## Grasland in doppelter Größe (`weite1.js`)

- **Fläche:** Radius 158 m statt 112 m, rund 71 700 m² begehbar. `layout1.js` leitet alle Halbmesser und Stückzahlen davon ab, das Höhenfeld hat 200 Felder auf 400 m (`FELD1`).
- **Zehn große Orte:** Falkenburg (Hof, Türme, Palas), Spiegelsee mit Insel und Damm, Lindenau (Dorf mit Kapelle), Säulentempel, Weltenbaum, Altes Aquädukt, Riesenkreis, Alter Friedhof,
  Karawanenlager, Obstgarten. `waehleOrte()` verteilt sie je Karte neu, `schliesseAn()` legt Wege und Querwege, `baueOrte()` stellt sie auf (fester Boden, genaue Kollision, Truhen, Laternen).
- **Fünf Orte aus den Morgenbauten (`morgenorte.js`, Bausatz `stage1_neu`):** Mühlenhof (Wassermühle, Schmiede, Gewächshaus, Hühner, Bienen), Wichteldorf (hohler Riesenbaum, Baumhaus mit Treppe, zwei Ausgucke mit Leitern und Hängebrücke), Marktwiese (Maibaum, vier Stände, Pavillon, Spielplatz),
  Alte Wacht (Turmruine mit Wendeltreppe, Säulentempel, Torbogen), Feengrund (Wasserfall mit Truhe dahinter, Feenring, Stammbrücke). Dazu die Feldkapelle am Friedhof und eine Steinbogenbrücke zur Insel im Spiegelsee.
- **Mehrere Stockwerke im Freien:** `L.podeste` hält begehbare Böden, Treppen, Leitern und Brücken als Höhenfunktionen in eigenen Koordinaten. `groundAt` nimmt den höchsten Boden, auf den man noch steigen kann; ab 1,6 m über dem Gelände gilt die Kollision des oberen Stocks (`L.colUp`). Prüfen: Wege mit `groundAt`/`colFor` ablaufen.
- **Leben:** Entenfamilien, Fische, Libellen und Seerosen am zweiten See, mehr Schwalben, Falter, Glühwürmchen, Schafe, Hühner, Ballons und Pilzhäuser; die neuen Häuser sind bewohnt (`stuben.js`).
- **Zeichnen:** Große Bauten als Fernstufen, mittlere Stücke bis 122 m (Brille), Kleinkram in Mauern bis 70 m. Blumen und Kleinpflanzen sind Instanzen (`Scatter`); als ein Netz lägen sie mit 400 MB im Grafikspeicher.
- **Holokarte:** Namen der Orte, zweiter See und Häuser. Die Miniaturen des Dorfkits erzeugt `BAUTEN='../dorf' … node tools/arena/karte.mjs 1` (`v2/assets/bauten/b1_karte*.bin`).

## Versunkene Wüste in doppelter Größe (`weite4.js`, `pyramidenbau.js`)

- **Fläche:** Radius 190 m statt 132 m, rund 88 000 m² begehbar. Gelände 440 × 440 m (`FELD4`), Höhlendecke bis 66 m, zwei Reihen Felsen am Höhlenrand.
- **Sechs Pyramiden:** Stufen, Knick, Ziegel, Obsidian, Schief, Garten. Jede Karte hat alle sechs, gemischt verteilt (`verteileArten`); Halle, Säulen, Wandbilder und Prunkstücke gehören zur Art (`richtePyramide`). Außenmaße, Tor und Halle sind gleich geblieben, `walls(p)` gilt also für alle.
- **Zwölf große Orte:** Karawanserei, Felsentempel der Kolosse, Versunkenes Viertel, Lotusquellen (zweiter See mit Damm und Insel, heilt), Tal der Gräber, Tempel der Löwin, Versunkene Flotte, Große Sonnenuhr, Bernsteinschlucht, Blühendes Tal, Nomadenlager (Feuer heilt), Sternwarte des Thot. `waehleOrte4()` verteilt sie, `schliesseAn4()` legt Wege und Querwege, `baueOrte4()` stellt sie auf (Truhen, Gegner, Lichter, genaue Kollision). Dazu 15 Fundstücke am Wegrand (`FUNDE4`).
- **Bausteine der Oasenstadt:** `stuecke(K)` in `bauplan4.js` liefert Tor, Mauer, Turm, Häuser, Stände, Brunnen und Pavillon mit Hindernissen und Licht; Stadt und Orte bauen mit demselben Werkzeug. `L.bauten` kennt Neigung (`rx`, `rz`) für versunkene Häuser.
- **Tempelteile im Freien:** `aussenstoffe(4, 'WE4_')` in `arenen.js` legt neben jedes `AR4_<Name>` ein `WE4_<Name>` mit denselben Netzen und normalem Tageslicht. Ihr Ursprung liegt teils in der Wand; `VOR` und `AB` in `weite4.js` gleichen das aus.
- **Zeichnen:** Halme, Büsche, Blüten und Kiesel sind Instanzen (`Scatter`).

**Licht und Staub:** Lichtschächte und Windhosen bestanden im Bausatz aus durchsichtigen Flächen mit harten Kanten. `lichtschaechte()` und `sandwirbel()` in `duenenglanz.js` malen sie weich: Die Helligkeit folgt dem Abstand des Blickstrahls zur Achse, deshalb hat der Kegel aus keiner Richtung einen Rand. Alle Schächte zusammen sind ein Zeichenaufruf, die Farbe passt zur Stimmung. Dieselben Kegel stehen in der schiefen Pyramide und im Garten unter dem Dachloch.

## Ebene 2 auf doppelter Fläche mit unterirdischen Eisgrotten

- `layout2.js`: Talradius 185 m (begehbar rund 92.000 m², vorher etwa die Hälfte), 15 große Orte aus `weite2.js` (Kloster, Grenzfestung, Wintermarkt, Tempel, Fischerdorf, Königsgräber, Wasserfall mit begehbarer Eisbrücke, Mammutfriedhof, Igludorf, Nordlichthain, Thermen, Magierturm, Holzfällerlager, Langschiff, Steinkreis), 11 kleinere Orte, 15 Fundstücke am Weg, 46 Truhen, 45 Lager.
- **Eisgrotten** (`grotte2.js` Daten, `grottenbau.js` Darstellung): zwei Eingänge am Talrand, Rampen bis 16 m unter das Tal, drei große Hallen, vier Kammern, als Rundweg verbunden. Das dritte Frostsiegel und der Frostriese liegen ganz unten. Die Grotten liegen außerhalb des Talkreises unter dem Berg; `L.heightAt` ist der Boden unter den Füßen, `L.oberAt` das sichtbare Gelände, `L.drin(x, z)` heißt „in der Grotte“.
- Beim Abstieg blenden Sonne, Nebel und Himmel über; ganz unten wird draußen nichts gezeichnet und umgekehrt. Im Gelände sind über den Toren echte Löcher (feines Netz von 0,45 m).
- Leistung: Lichtkreise und Spuren am Boden (`lichthof.js`, `spuren.js`) sind in allen Ebenen gekachelt, Kleinteile unter 3,2 m haben eine eigene Sichtweite.

## Ebene 3: große Schächte und sechs Hallen (`saele3.js`, `stadt3.js`, `layout3.js`)
Alle Maße der Mine hängen an `GS` (Rastermaß 1,25 m) und `WEIT`: Hauptstrecken sind 6,25 m breit und 4,9 m hoch (`FIRST`), Nebenstrecken 5 m, das begehbare Gebiet ist von rund 3200 auf 9300 m² gewachsen. Türstöcke, Verzug, Pendelbeile, Lampen und Fallen wachsen mit.
- **Hallen:** An den äußeren Spalten liegen sechs Höhlen mit 31 × 31 m und 14 m Höhe, je Run in anderer Reihenfolge: Förderhalle, Geistersiedlung, Kristalldom, Zwergenschmiede, Königsgruft, Pilzsee. `planeSaele` legt sie fest, `richteSaal` richtet sie ein (Bauteile der Bergmannsstadt `B3_` und der Wächterhalle `WE3_`), jede hat eine Truhe, zwei Lager und eigene Wegpunkte für die Gegner. Beim ersten Betreten erscheint ihr Name, auf der Weltenkarte stehen sie als Fundorte.
- **Fels:** `saalschale` baut die Kuppel nach `SAALPROFIL` mit Kragen zur Strecke, `aufsetzen` rückt Tropfsteine und Drusen per Strahl an den wirklich gebauten Fels. `L.imSaal` (0 Strecke, 1–6 Halle, 255 Stadt) steuert Lichtfeld und Sichtfeld.
- **Königsstrecken:** Bis zu neun Strecken bekommen statt Holz Steinbögen, Wandpfeiler mit Laternen und Pflaster (`koenigsstrecken`; in der Variante „zerfall“ höchstens fünf).
- **Kammern und Kreuzungen:** Kräne, Stände, Pochwerk und Straßenlampen der Stadt in freien Ecken.
- **Tiefenhallen (`stage3_neu`):** Förderturm mit fahrendem Korb, Hochofen mit Zwergengesicht, Zwergentor mit Goldlager, Kristalladern, Quellkopf und der steinerne König im Pilzsee. Pilzsee und Kristalldom haben echte Seen mit Spiegelung (`hallenseen` in `wasser.js`).
- **Instanzen statt Kopien (`Stufenwerk` in `cells.js`, 26.12.2026):** Häufige Bausteine (`inst` im `StaticBatch`: ab 45.000 bis 60.000 Ecken in Summe) liegen nur noch einmal im Grafikspeicher und behalten ihre Nah- und Fernstufen. Mine 402 → 211 MB, Grasland und Wüste je rund 70 MB weniger, das Bild bleibt gleich. `Weitenwerk` in `assets.js` staffelt die Sichtweite in der Wüste nach Größe.
- **Oberkanten:** `setz` merkt sich die Höhe des Bauteils (`HOCH3`), seine Kollision hält Besenflieger nur bis zum Dach auf.

## Ankunftsplätze (`ankunft1`, `ankunft2`, `ankunft4`)

Jede Ebene empfängt den Spieler mit einem gestalteten Platz, `L.ankunft` ist sein Koordinatensystem. Hier steht nie ein Lager, der Weg bleibt frei, und alles weicht weiteren Wegen aus (`L.pathDist`).
- **Ebene 1 (`weite1.js`):** alter Torbogen im Rücken, Lampions über dem Weg, links und rechts Picknick, Blumenwagen und das Lager eines Händlers.
- **Ebene 2 (`weite2.js`):** Torbogen mit Bannern und Statuen, Lager der Kundschafter mit Wachturm und Schlittenhunden, warme Quelle unter dem Nordlichtbaum, ein Mammut im Eis.
- **Ebene 3 und 5:** Stadt der Bergleute (`stadt3.js`) und Ankunftsraum (`gang5.js`).
- **Ebene 4 (`weite4.js`):** Prachtstraße mit Obelisken, Widdersphingen und Kolossstatuen, links Nomadenlager, rechts ein Garten mit Wasser.

**Wegränder (Ebene 2 und 4):** Entlang aller Wege steht alle paar Schritte etwas am Rand, abwechselnd links und rechts: im Eis Beerenbüsche, Eislaternen, Zäune, Kristalle, Steinmänner und Trittsteine (`wegrand2` in `weite2.js`), in der Wüste Kakteen, Laternen, Amphoren, Bernstein, Säulenreste und kleine Schreine (`wegrand4` in `weite4.js`). Orte, Lager, Brücken und Wasser bleiben frei.

**Schlund (Ebene 5):** Zwischen dem Hof der Höllenglocke und dem Schwarzen Tor weitet sich der enge Hals zu einem 8,8 m hohen Raum mit vier Lavafenstern und einem Rippenbogen (`schlund` in `gang5.js`).

## Bildpacker für die Brille (`packbild.js`)

- **Was:** Nach dem Hochladen rechnet die Grafikkarte jedes große Bild (ab 256 × 256) in ASTC 4×4 um: ein Byte je Bildpunkt statt vier. Der Bildspeicher einer Ebene sinkt auf etwa ein Drittel, und beim Zeichnen liest die Karte viel weniger. Dateien und Downloads bleiben gleich. Gebaut vom Artist der Gruppe (Paket 78).
- **Wann:** Hinter der Schwarzblende in einem Zug, im Spiel in kleinen Happen (`packer.bild` in der Hauptschleife). Tafeln, Spiegel, Schatten und alles, was sich ändert, bleibt unverdichtet. Einzelne Bilder schließt `image.rwRoh = true` aus.
- **Sicherheit:** Nur bei `lightKits()`. Beim Start packt er vier Probebilder und liest sie zurück; weicht etwas ab, schaltet er sich ab. Verliert das Gerät die Grafik mitten im Packen, startet `bergung.js` das Spiel in diesem Tab ohne ihn. `?astc=0` schaltet ihn von Hand ab.
- **Feine Bilder (`feinbild.js`, Paket 79):** Weil gepackte Bilder nur ein Viertel kosten, reicht der Packer nach dem Start der Ebene anderthalbfach bis doppelt so feine Fassungen nach. 107 davon holt die Brille als Abschnitt aus den PC-Modellen (HTTP Range), 76 liegen als AVIF in `assets/fein/`. Das Spiel wartet nie darauf; fehlt etwas, bleibt das bisherige Bild. `tools/assets/feinorte.mjs` trägt die Lage der Abschnitte ein, `fassung.mjs` ruft es bei jedem Veröffentlichen auf. Weder `assets/fein/` noch die PC-Modelle gehören in den Vorrat der Brille. `?fein=0` schaltet nur die feinen Bilder ab.
- **Nah am Boden (Paket 80):** Gras, Schnee und Sand haben auf der Brille Relief bis 13 m und bis 5 m ein feines Korn (`KORN` in `hd.js`). Hände, Ärmel und Stab haben ebenfalls Relief.
- **Nahbild (`nahbild.js`, Paket 82):** Ein Kachelbild mit Poren und Körnung (`assets/nahkorn.webp`) blendet sich näher als 4,5 m über Mauern, Putz, Stein, Holz und das Buchleder, aufgelegt nach der Lage in der Welt. Auf der Brille überall, am PC nur bei den Bauten der Ebenen 2 bis 5. Kosten: 1,3 MB Bildspeicher, keine zusätzlichen Zeichenaufrufe.

## Ebene 5: die Gänge des Höllenschlunds (`gang5.js`, `gangbau5.js`)
Der Weg vom Ankunftsraum zur großen Halle ist kein schmaler Gang mehr, sondern eine Folge riesiger Kammern (begehbar 2350 statt 590 m², Decken 9,6 bis 18 m hoch).
- **`gang5.js`** (reine Rechnung): `TEILE5` nennt alle Teile mit Weg (`hw`, `r`) und Raum (`aw`, `ar`), dazu Decken, Kanten, Kollision und `richteGang` (Einrichtung, Licht, Lager, Truhen). Offene Teile haben links und rechts Lava.
- **Kammern:** Drachengerippe, Lavakessel mit Dammweg, Kettenbrücke über die Schlucht, Ahnenhalle mit zehn Wächterstatuen, Seelenkammer mit Orgel, Dornengang, Hof der Höllenglocke. `KAMMERN5` trägt die Namen (erscheinen beim ersten Betreten und auf der Weltenkarte).
- **Große Gangteile** (Bausatz `stage5_neu`, Helfer `neu` und `seele` in `gang5.js`): Zwei Titanen stemmen die Decke des Startraums, man läuft durch einen Drachenschädel in vier Rippenbögen mit Rückgrat, Dämonen hocken im Glutstrom, ein Fallgittertor öffnet die Ahnenhalle (Wandfelder aus Schädelnischen und Lavafenstern), Dornenbögen, Kettenpfeiler mit Hakenvorhang, zwei Höllenwächter vor dem Schwarzen Tor. `BOGEN` nennt die Durchflughöhe je Bogen; `ceilAt` in `layout5.js` senkt den Besen dort von selbst. Die Felsschale bleibt am vorderen Rand (z = 84) offen, damit man aus dem Hals in die große Halle sieht.
- **`gangbau5.js`** (Bild): Wände und Decke aus Basaltsäulen in Stufen, geschlossene Felsschale dahinter, Türstürze an niedrigeren Durchgängen, Lavaströme aus Drachenmäulern, Riesenketten, blinzelnde Augen im Fels, Grollen mit rieselndem Staub alle 24 bis 46 Sekunden.
- **Licht:** Die Lichtkarten der Halle (`glutthron.js`) reichen bis z = 210. In den Gängen ist das Grundlicht dunkler, die Lava leuchtet von unten.
- **Fliegen:** `L.gangFrei` erlaubt den Besen auch über Lava, `voraus()` in `fliegen.js` senkt ihn rechtzeitig vor niedrigeren Decken. `col.resolve(pos, r, y)` beachtet im Flug die Oberkanten.

### Fernstufen auf geteilten Ecken
`geteilt()` in `assets.js` legt gleiche Ecken einfarbiger Bausteine zusammen. Alle Fernstufen (`fern`, `weit`, `horizont`, `vor`) werden dabei mit umgeschrieben. Vorher zeigten die ferneren Stufen auf falsche Ecken, und leuchtende Streifen zogen quer durch die Welt.

### Vorführmodus

Mit `?vorfuehrung` hinter der Adresse startet das Spiel mit einem eigenen Spielstand, der nur im Arbeitsspeicher liegt: alle sechs Besen, 50.000 Münzen, 5 Rubine, alle Ebenen und Magier offen. Die echten Spielstände werden dabei weder gelesen noch geändert; ohne den Zusatz ist alles wie gewohnt. Beim Neuladen beginnt die Vorführung von vorn (`v2/js/progress.js`, `VORFUEHRUNG`).

### Höhlen im Grasland und in der Wüste

- **Moosgrotte** (Ebene 1) und **Skorpiongruft** (Ebene 4) sind begehbare Höhlen unter dem Hang am Kartenrand. Die Grundrisse stehen in `v2/js/hoehlenplan.js` (`HOEHLEN`), der Platz am Rand wird je Karte gewählt (`waehleHoehle`), Wände und Einrichtung setzen `baueHoehle` und `richteHoehleEin`. Die Form rechnet dieselbe Technik wie bei den Eisgrotten (`grotte2.js`), gezeichnet wird in `v2/js/hoehle.js`: Fels ohne Bildkoordinaten (von drei Seiten projiziert), Licht der Pilze und Feuer fest in die Ecken gerechnet.
- In jeder Höhle wartet ein **Miniboss** (`v2/js/hoehlenbosse.js`): Morchelbart, der Sporenkönig, und Sereth, die Skorpionkönigin. Beide haben sieben eigene Angriffe, drei davon erst auf höheren Schwierigkeitsgraden. Dazu Truhen in den Kammern und hinter dem Boss.
- In den Höhlen geht es nur zu Fuß, Besen landen am Eingang. Der Spielrand (`col.R`) gilt in der Höhle nicht (`col.ausser`).
- **Keine Schlitze ins Leere:** Hinter jeder Fuge zwischen zwei Höhlenteilen liegt eine Manschette (`fugen`, `manschette` in `v2/js/grotte2.js`, auch in den Eisgrotten). Die feinen Hüllen der Räume bleiben 36 bis 44 m weit stehen, weil die groben Fassungen neben den Toren Löcher haben.
- **Weltenkarte unter der Erde:** Wer tief genug in einer Höhle steht (`inHoehle` in `karteninhalt.js`, mit etwas Spielraum am Tor), sieht statt der Landschaft den Grundriss dieser Höhle mit Hallen, Truhen, Miniboss und dem nächsten Ausgang. Das gilt für Moosgrotte, Eisgrotten und Skorpiongruft, in der großen Karte und im Zauberbuch.

## Eichbart neu (Boss der Ebene 1)

Eichbart ist komplett neu gebaut (Skripte in `tools/eichbart/`): ein rund 7 m hoher Titan aus gedrehten Wurzelsträngen, mit Runenstein auf den Schultern, Armschienen, Geweihkrone, Laubkranz, Laternen
und leuchtendem Herzholz im Bauch. Er steht jetzt in einer Reihe mit Hrimgar, Morl und Kheret.

Sein Kampf ist ein Zweikampf statt Weglaufen. Die meisten Angriffe zielen auf den Spieler und lassen sich mit einem Schritt, Dash oder Sprung umgehen; nach den großen Schlägen ist er offen
(Hammerfäuste 1,75 s, Dreierschlag 1,15 s, Wurzeltrunk unterbrochen 3 s) und nimmt mehr Schaden. Flächenangriffe (`fl: 1`: Stampfer, Eichelhagel, stürzender Baum) gibt es erst in Phase 2. Sie teilen sich eine
Sperrzeit von 18 s (`flaeche` im Plan). Der Wurzeltrunk heilt ihn langsam, bis genug Schaden ihn unterbricht.
