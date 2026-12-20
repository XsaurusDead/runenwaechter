# Runenwächter

Ein Zauber-Roguelike in VR für die **Meta Quest** (WebXR). Ihr spielt **allein oder online mit bis zu 4 Spielern**, und im Browser geht es auch mit der Maus.
Ihr zeichnet Runen mit dem Controller in die Luft, wirkt damit Zauber und kämpft euch durch offene Stages voller Kreaturen aus alten Sagen.

**Spielen (Version 1):** https://xsaurusdead.github.io/runenwaechter/

**Version 2** (Neuaufbau, allein oder online mit bis zu 4 Spielern): https://xsaurusdead.github.io/runenwaechter/v2/ – Magierschloss mit Globus, Zauberladen, Skin-Laden und eigenem Zimmer, 10 Magier mit je 6 Skins, 30 findbare Zauber, Erfolge, drei Ebenen (Grasland, Kohlemine, Lavahalle) mit Bossen und Nebel nach 15 Minuten. Grasland und Mine werden bei jedem Run neu gewürfelt, dazu Musik für Menü, Schloss, jede Ebene und jeden Boss, ein Einstellungsmenü im Spiel (Y) und Springen (A). Konzept in [docs/DESIGN.md](docs/DESIGN.md), Asset-Quellen in [docs/ASSETS.md](docs/ASSETS.md).

## Mit Freunden spielen

1. Ein Spieler tippt auf **„Lobby erstellen“** und bekommt einen 5-stelligen Code.
2. Die anderen (bis zu 3) geben den Code ein und tippen auf **„Beitreten“**.
3. Der Host startet mit **„Start in VR“** oder **„Start im Browser“**. Danach treten die anderen per Knopf bei.

Die Verbindung läuft direkt zwischen den Geräten (WebRTC über PeerJS). Ein eigener Server ist nicht nötig. Wer später kommt, kann mitten im Run dazustoßen.
Hinweis: In wenigen sehr strengen Netzwerken (manche Firmen- oder Mobilfunknetze) klappt die direkte Verbindung nicht.

## So läuft ein Run (wie bei „The Binding of Isaac“)

- Jede **Stage** ist eine offene Welt mit eigenem Design: Verwunschener Wald → Nebelmoor → Windspitzen → Glutschlund → Kristallgrotten → Sternengarten. Danach geht es tiefer und schwerer weiter.
- Folgt der **roten Lichtsäule** zum Boss. Nach seinem Sieg öffnet sich das Portal zur nächsten Stage.
- Unterwegs **lauern Kreaturen hinter Felsen, Bäumen und Ruinen**. Spinnen seilen sich ab, Basilisken graben sich aus dem Boden, Raben stoßen vom Himmel herab, und Wasserspeier stehen als Statuen herum und erwachen.
- **Relikte** verändern eure Zauber und stapeln sich, z. B. „Zwillingsfunke“ (+1 Pfeil), „Splitterkern“ (Feuerball zerspringt) oder „Irrlicht-Begleiter“. Ihr findet sie im Schatzaltar (jeder wählt eines), beim Boss und beim Wanderhändler.
- Gold und Stufe teilt die Gruppe. Wer am Boden liegt, wird wiederbelebt, wenn ein Freund 3 Sekunden danebensteht. Liegen alle am Boden, ist der Run vorbei.

## Kreaturen

Waldspinne, Spinnenbrut, Schattenrabe, Wolpertinger, Irrlicht, Giftkröte, Basilisk, Kelpie, Greif, Harpyie, Wasserspeier, Feuersalamander, Mantikor, Glutfledermaus, Kristallspinne, Sternenhirsch und Himmelsrochen.
**Bosse:** Spinnenkönigin, Moorhydra, Sturmgreif, Glutdrache, Kristall-Lindwurm und Sternendrache.
Alle Kreaturen stammen aus Sagen und Folklore und werden direkt im Spiel aus geometrischen Grundformen gebaut.

## Steuerung

| | Meta Quest | Browser |
|---|---|---|
| Umsehen & Zielen | Kopf und Stab | Maus (einmal ins Bild klicken fängt den Zeiger, Esc gibt ihn frei), Fadenkreuz in der Mitte |
| Zaubern | Abzug halten, Form zeichnen, loslassen | Linke Maustaste halten, Form zeichnen (Kamera steht still), dann mit der Maus zielen und loslassen |
| Basiszauber | einen Strich oder Winkel zeichnen (kurzes Antippen löst nichts aus) | Strich oder Winkel zeichnen; rechte Maustaste wirkt den ersten Basiszauber, 1–6 den Zauber im Platz |
| Laufen | Linker Stick | WASD (Umschalt: sprinten), Leertaste springen |
| Drehen | Rechter Stick (30°-Schritte) | Maus oder Q/E |
| Sprachchat | automatisch in der Lobby · Y → Stimmen: Lautstärke je Mitspieler | O → Stimmen |
| Zauberbuch & Relikte | Nach unten schauen | Taste B |

| Geste | Zauber | ab Stufe |
|---|---|---|
| Kurz tippen | Arkaner Pfeil | 1 |
| Kreis | Feuerball | 1 |
| Zickzack | Kettenblitz | 2 |
| V | Frostwelle | 3 |
| Dreieck | Heilung | 4 |
| Quadrat | Meteor | 5 |

## Technik

Reines HTML + JavaScript-Module ohne Build-Schritt. Three.js 0.180 und PeerJS 1.5.5 werden über jsDelivr geladen.

| Datei | Inhalt |
|---|---|
| `js/main.js` | Steuerung (VR + Browser), Lobby, Host/Client-Ablauf, HUD |
| `js/sim.js` | Host-Simulation: KI, Hinterhalte, Bosse, Geschosse, Beute, Stage-Ablauf |
| `js/view.js` | Darstellung aus Schnappschüssen: Kreaturen, Effekte, Objekte, Mitspieler-Avatare |
| `js/net.js` | Peer-to-Peer-Netzwerk (PeerJS) |
| `js/creatures.js` | Kreaturen- und Bossmodelle mit Animationen |
| `js/stages.js` | Biome, Layout aus Seed, Optik |
| `js/items.js` | Relikte |
| `js/optimize.js` | Fasst statische Teile zusammen (weniger Draw Calls für die Quest) |
| `js/gestures.js` | Gestenerkennung |
| `js/spells.js`, `js/ui.js`, `js/fx.js`, `js/audio.js`, `js/rng.js` | Zauberliste, Anzeigen, Effekte, Klänge, Zufall |

Der Host simuliert die Welt und schickt 20-mal pro Sekunde einen Schnappschuss. Alle Geräte erzeugen die Welt aus demselben Seed.
Lokal testen: im Ordner `python3 -m http.server` starten und `http://localhost:8000` öffnen. Mit eigenem PeerJS-Server: `?peer=localhost:9000` an die Adresse hängen.
