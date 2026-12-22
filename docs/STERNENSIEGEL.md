# Sternensiegel · Runenwächter

HD-Oberflächen für die beiden Spielversionen im [Repository](https://github.com/XsaurusDead/runenwaechter/tree/ae5cd1eda1da1ef9e614228bdbdca40d6e9c14dc). Grundlage ist der Stand `ae5cd1eda1da1ef9e614228bdbdca40d6e9c14dc`.

## Ausprobieren

Öffne nach dem Entpacken [Sternensiegel.html](Sternensiegel.html) in einem aktuellen Browser. Die Datei enthält die Bilder und den Code für alle 25 Vorschauansichten. Klicke im Zauberladen auf einen Preis oder wähle im Skin-Laden einen Magier, eine Robe und anschließend „kaufen“. Über die Navigation erreichst du auch die anderen Stationen. In schmalen Fenstern sitzt die Auswahl oben. Die Schaltfläche „PNG speichern“ exportiert die sichtbare Tafel in voller Auflösung.

Das Testprofil startet mit 4.280 Münzen. Es lebt nur in der geöffneten Vorschau. „Profil zurücksetzen“ lädt sie neu. Die Tafelansichten verwenden den Spielcode für die Käufe. Start, Lobby, Musik, Mikrofon und Abenteuerausgänge sind simuliert. Die 3D-Puppe ist nur im Spiel sichtbar. Der Löschdialog hat in der Vorschau keine Wirkung. **Im eingebauten Spiel löscht „Endgültig löschen“ den echten lokalen Spielstand.**

[Startbild](Vorschau/Start.png) · [Zauberladen](PNG/Ansichten/laden.png) · [Skin-Laden](PNG/Ansichten/skins-aldren.png) · [Ton](PNG/Ansichten/Ton.png) · [VR-Steuerung](PNG/Ansichten/Steuerung-VR.png) · [Dateimaße](manifest.json)

## Einbau mit Git

Der Patch enthält die Änderungen für V1 und V2 einschließlich der neuen Dateien und des Titelbilds. Das Verzeichnis `Einbau` enthält dieselben Dateien als lesbare Kopiervorlage. Wähle einen der beiden Wege. Bei eigenen Änderungen am Spiel ist der Patch vorzuziehen, weil vollständige Dateikopien eure Änderungen überschreiben können.

1. Sichere lokale Änderungen. Lege `Sternensiegel.patch` in den Stamm der Spielkopie neben `index.html`.
2. Öffne dort ein Terminal. Prüfe mit `git apply --check Sternensiegel.patch`, ob die Änderungen zum aktuellen Stand passen.
3. Wenn der Test erfolgreich war, führe `git apply Sternensiegel.patch` aus. Ein separater Kopiervorgang entfällt. Bei Konflikten vergleiche die betroffenen Dateien mit denen in `Einbau`.
4. Starte die Website wie bisher aus dem Repository-Stamm über HTTP auf localhost oder über HTTPS. Das Hauptverzeichnis bedient V1, `/v2/` bedient V2. Das gemeinsame Verzeichnis `/sternensiegel/` muss für beide erreichbar sein. Bei einer Veröffentlichung müssen auch die neuen Dateien aus diesem Ordner eingecheckt sein. Die vorhandenen Abhängigkeiten des Spiels bleiben bestehen.
5. Zum Rückbau auf unverändertem Stand prüfe `git apply -R --check Sternensiegel.patch` und verwende anschließend `git apply -R Sternensiegel.patch`.

**Ohne Git** kopiere den Inhalt von `Einbau` in eine Sicherungskopie des passenden Repository-Stands. Für V2 allein genügen die Ordner `Einbau/v2` und `Einbau/sternensiegel` im Stamm. Für V1 allein verwende `Einbau/index.html`, `Einbau/js` und `Einbau/sternensiegel`. Die Vorschau und die PNG-Sammlung werden vom Spiel nicht geladen.

## Umfang

| Bereich | Enthaltene Oberflächen |
| --- | --- |
| Browser | Titelmotiv mit Magierschloss, Ladeanzeige, Startauswahl, Hilfen, Grafikqualität, Löschdialog, Lobbyliste, Codeeingabe, Spielerstatus, Pause, Mauszeigerhilfe und Fadenkreuz |
| Einstellungen | Ton, Stimmen, Mikrofonpegel und Geräte, Grafik, Bildrate, Steuerung für Maus und VR, Zehnerschritte, Plus und Minus, Auswahltasten, Schließen |
| Zauberladen | Alle sechs Elemente, Preise, Rabatte, Fundchancen, drei Verbesserungen je Zauber mit Stufenanzeige, Legendärtexte, Rückmeldungen und Freischaltungen |
| Skin-Laden und Spiegel | Zehn Magier, je sechs Roben mit den Originalfarben, Sperren, Kauf, Ausrüsten und Basiszauber |
| Weitere Stationen | Weltenglobus, Schwierigkeiten, Stabständer mit Zubehör, Lesepult mit zwei Startplätzen, Trophäenwand mit Fortschritt und Seitennavigation |
| Abenteuer | Armschiene, Zauberliste mit Tränken, Münzen, Schlüssel und Abklingzeiten, Schriftrollen und Slotwechsel, Pause, Koop-Menü, Sieg, Niederlage und Ansagen |
| Weltanzeigen | Zielmarke, Zeichenspur im Browser, Gegner- und Bossleisten, Trefferzahlen, Namen, Wegweiser und Bestiarium, Treffer-, Übergangs- und Geisterfarben |
| V1 | Start- und Beitrittsdialoge, Gruppencode, Pausenfenster, Zauberbuch, Gesten, Relikte, Wanderhändler, Preis- und Portaletiketten, Kompass, Boss-, Gruppen- und Spieleranzeigen |

Die Holo-Karte, Figuren, Gegenstände und übrigen räumlichen Modelle bleiben 3D-Objekte des Spiels. Die Erkennung der Gesten, Preise, Belohnungen, Spielstände und Netzwerkregeln stammen weiterhin aus dem Spiel. Die Gestenformen wurden für die Grafik aus dessen Punktfolgen übernommen. Die Gravur auf dem Schlossteppich behält ihre ursprüngliche Darstellung.

## Dateien für die Gestaltung

- `PNG/` enthält 380 Exporte einschließlich 58 Beispielansichten. Preise und Texte sind nur in Ansichtsbeispielen und beschrifteten Varianten fest. Im Spiel werden sie dynamisch gezeichnet.
- `Einbau/sternensiegel/zeichen/` enthält 33 frei skalierbare SVG-Symbole. `atelier.js` enthält dieselben Pfade für die Canvas-Ausgabe sowie Rahmen, Farbgebung, Text und Siegel. Nach Änderungen an gemeinsam genutzten Zeichen die SVG- und Canvas-Fassung synchron halten.
- `control.js` zeichnet Knöpfe, Runenmedaillons, Roben, Balken und Hinweise. `combat.js` stellt gemeinsame Texturen für Gegnerleisten und Zeiger bereit. `skin.css` gestaltet die HTML-Ansichten. `Nacht.png` ist das eigens generierte Titelmotiv.
- `PNG/Zauber/` ist nach den 50 Zauber-IDs benannt. `PNG/Runen/` enthält die 50 Gestenvorlagen. Mehrere Zauber verwenden dieselbe Rune. Bei Roben und Ausrüstung können identische Farbkombinationen und Kategoriesymbole wiederkehren. Die Dateien sind nach ihrem Einsatz im Spiel geordnet.
- `PNG/Buttons/` enthält Ruhe-, Fokus- und Druckbilder sowie inaktive Varianten. Sperren bleiben dort anklickbar, wo das Spiel einen Hinweis auf die Freischaltbedingung gibt. Wirklich deaktivierte Tasten lösen keine Aktion aus.

## Auflösung und Bewegung

Die großen Tafeln arbeiten intern weiter mit 1024 × 768 logischen Einheiten. Die Trefferprüfung bleibt damit unabhängig von der Texturauflösung. Standardmäßig verwenden sie 1536 × 1152 Pixel im Spiel und 2048 × 1536 Pixel in der Galerie. Für andere Geräte kann direkt vor dem Modulskript in der jeweiligen HTML-Datei `<script>window.RUNEN_UI_SCALE = 2</script>` gesetzt werden. Der Wert 1 spart Speicher. Der Wert 2 erzeugt die doppelte Kantenlänge gegenüber dem logischen Raster. Die tatsächliche Bildrate hängt vom Gerät ab.

Der Fokus hebt die Schaltfläche leicht an und beleuchtet ihren Rand für den Übergang von 145 ms. Der Druck federt in 150 ms zurück. Beim Schließen bleibt das Druckbild kurz sichtbar. Aktionen werden sofort ausgelöst. Die Browserpräferenz für reduzierte Bewegung wird berücksichtigt. Inaktive Tafeln benötigen keine fortlaufende Animationsschleife. Eingehende Daten, etwa der Mikrofonpegel, aktualisieren die jeweilige Ansicht wie bisher.

## Prüfstand

- Patch vorwärts gegen den angegebenen Stand und rückwärts gegen die lokale Einbaukopie geprüft.
- Die UI-Module wurden mit Three.js, Canvas und simulierten Zeigerstrahlen geprüft. Dazu gehörten Trefferflächen, Fokus, Druck, Kauf eines Zaubers und eines Skins, Münzabzug, Einstellungswechsel und einmalige Dialogauslösung.
- In Edge wurden alle 25 Vorschauansichten geladen und ein Kauf per Mausereignis ausgeführt. Eine lokale Spielkopie erreichte den Start von V1 und V2 sowie sieben V2-Stationen und das Einstellungsfenster. Für diesen Test wurde die lokal verfügbare Three.js-Version 0.187 anstelle der im Spiel verlinkten 0.180 verwendet. Die externe Lobbyverbindung war deaktiviert. Die Einstellungen wurden zur Sichtprüfung direkt aus dem Spiel-Canvas angezeigt.
- Ein Test mit echter Meta Quest, VR-Controllern, Mikrofon und verbundenen Mitspielern war nicht möglich. Die Bilder sind Browser- und Canvas-Aufnahmen. Die Galerie liefert keine Messung der Leistung auf der Brille.
