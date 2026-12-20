# Runenwächter 2 · RuneFX

Das Paket enthält die 50 Zauber aus der mitgelieferten Fassung von spells.js. Die 126 Animationen liegen direkt in den GLBs. Der Zauberatlas zeigt alle Clips offline in einem WebGL-2-Browser. Er spielt auch einmalige Clips zum Vergleichen wiederholt ab. Die Suche findet Namen, Element und ID. Die Zeitleiste lässt sich zum Prüfen einzelner Posen anhalten.

## Einbau in v2

1. Den Ordner `assets/spells/` nach `v2/assets/spells/` übernehmen. Die Verzeichnisnamen sind die originalen IDs aus SPELLS.
2. `js/rune-player.js` und `js/rune-bridge.js` nach `v2/js/` kopieren. Die vorhandene Importmap muss `three` und `three/addons/` auf dieselbe Three.js-Version auflösen. Der Player nutzt GLTFLoader und SkeletonUtils aus den Add-ons.
3. Für die exakt mitgelieferte Ausgangsfassung ist `js/view.js` die bereits angepasste Version. Bei lokalen Änderungen im Spiel die Unterschiede anhand von `view.patch` übernehmen. Der Patch bezieht sich auf `v2/js/view.js` ab Projektwurzel. Er lässt sich dort mit `git apply --check view.patch` prüfen. Nur eine der beiden Einbauvarianten verwenden.
4. `spellfx.js`, `spells.js`, `sim.js`, Netzwerkcode, Physik und Trefferberechnung bleiben erhalten. Die bisherige Darstellung greift weiterhin, solange ein Asset fehlt oder das Ereignis unbekannt ist. Die drei JS-Dateien aus diesem Paket sind eine Ergänzung des bestehenden Spiels.
5. Über den vorhandenen Spielserver laden. Das Spiel muss die GLBs relativ zur URL von `rune-player.js` unter `../assets/spells/<id>/<id>.glb` ausliefern. Die Galerie und PNGs gehören nur zur Abnahme und müssen nicht mit ins Deployment.

### Ladezeit

View startet beim Erstellen automatisch die Vorladung mit vier parallelen Abrufen. Für einen vollständig umgestellten ersten Cast im vorhandenen Ladebildschirm auf `await view.runeFX.ready` warten. Das Ergebnis ist ein Array der nicht geladenen IDs. Alternativ vor dem Erstellen der View laden.

```js
import { warmRuneFX } from './rune-bridge.js';
const failedIDs = await warmRuneFX();
if (failedIDs.length) console.warn('RuneFX', failedIDs);
```

Der Player speichert Geometrie und Materialien gemeinsam. Pro Instanz wird nur die benötigte Phase geklont. Bis zu 24 kurzlebige Effekte können für spätere Aufrufe wiederverwendet werden. `view.clear()` räumt die aktiven Instanzen und den Pool auf. Eine zusätzliche Aktualisierung durch den Hauptloop ist bei Verwendung der angepassten View überflüssig.

## Zuordnung im Renderer

| Bestehender Einstieg | Neue Darstellung |
|---|---|
| createProj, predict, Snapshot | Zuordnung über SPELLS[id].proj. Die View behält die bisherige Interpolation und Schwerkraft. Der Clip folgt der Geschwindigkeit mit −Z als Spitze. Ein Fächer teilt sich den Cast, jedes Geschoss hat eine eigene Flug- und Trefferanimation. |
| zn, zx, updateZones | Angelehnt an die vorhandenen Typen heil, blizzard, ranken, wolke, zeit, turm, falle, fwall und eiswall. Position, Bewegung, Winkel, Zeit und Ende folgen der View. |
| bolt, zap | Pro Punktepaar ein Segment. Kugelblitz besitzt zusätzlich einen eigenen beam-Clip. |
| ray, cone | Der Dauerstrahl kann sich über b2 teilen. Eine Folge von Ticks erneuert bestehende Kanäle. Bei ausbleibendem Tick enden sie nach 0,29 s. Der Drachenatem zeigt einen zusätzlichen Treffer, wenn das Ereignis einen Zielpunkt b liefert. |
| buff, unbuff | Die Hülle folgt dem Kopf. Beim lokalen Spieler wird ihre Deckkraft reduziert. |
| bloom, nova | Einmalig expandierende Welle in tatsächlicher Größe. |
| meteor, donner, seele | Warnfläche und Fallphase laufen bis zur gemeldeten Verzögerung. Danach wird der Treffer ausgelöst. |
| curse | Mal am angegebenen Ziel oder an einem räumlich passenden Gegner. Fehlt die Zuordnung, bleibt es am gemeldeten Ort. |
| step | Start- und Zieleffekt, bei gesetztem decoy zusätzlich die 0,9 Sekunden lange Abbildanimation. |

Die vorhandene Logik für Schadenszahlen, Audio, Legenden-Spezialeffekte und allgemeine Treffer bleibt im Spiel. Alle vier Seltenheiten verwenden denselben Modellsatz. Anzahl der Geschosse, sekundäre Ziele und zusätzliche Zonen kommen von der Simulation.

### Zu prüfende Annahmen im vollständigen Spiel

- Die gelieferten Snapshot-Tupel enthalten den Geschosstyp, aber keine eindeutige Turm-ID. Bei passenden Projektiltypen nutzt die Bridge die Nähe zur Turmspitze, um zwischen Turm- und Spielerprojektil zu unterscheiden. Bei unmittelbar nebeneinander wirkenden Spielern und Türmen kann das uneindeutig sein. Bei vorhandener expliziter Quelle diese bevorzugen.
- Für Flüche wird zuerst target bzw. id probiert, dann ein Gegner innerhalb von 0,72 m. Für exakte Bindung bei großen Gegnergruppen die Host-ID durchreichen. Der Kopf des Spielers dient bei fehlendem Stabursprung teilweise als Bezugspunkt. Eine Rune direkt vor dem eigenen Gesicht wird bei Schutz und Fluch ohne Stabposition ausgelassen.
- Ein vorzeitiges zx einer Falle wird als Auslösung behandelt. Das reine Auslaufen der lokalen Dauer erzeugt keinen Treffer. Allgemeine boom-Ereignisse ohne eindeutige Quelle bleiben beim alten Renderer. Falls die Simulation parallel zum Entfernen desselben Geschosses einen weiteren boom sendet, die visuelle Doppelung anhand einer verlässlichen Ereignis-ID abgleichen. Keine Schadensermittlung in die Bridge verlagern.
- Das vollständige Spiel und ein Quest-3-Headset standen für den Test nicht zur Verfügung. Beim Gerätetest besonders neun gleichzeitige Projektile, überlappende Felder, mehrere Schutzhüllen, beide Augen im Nahbereich und den Levelwechsel prüfen. Die Grenzen sind die Asset-Vorgaben des Projekts. Sie garantieren keine konkrete VR-Bildrate.

## Direkter Zugriff ohne View

```js
import { loadRune, RunePlayer } from './rune-player.js';
await loadRune('eiswall');
const fx = new RunePlayer(scene);
const at = [0, 0, -4];
const scale = [6.4, 1, 1];
fx.play('eiswall', 'area', {
  at, scale, life: 6,
  end: () => fx.play('eiswall', 'impact', { at, scale })
});
// Nur bei eigenständiger Nutzung in jedem Renderframe aufrufen.
function updateEffects(seconds) { fx.update(seconds); }
```

`play()` liefert ein Handle mit `root`, `stop()` und `left`. Zum Aktualisieren eines Strahls `fx.segment(handle, start, ziel)` verwenden. Der Player setzt die Gruppe des Clips und das dazugehörige Gelenksystem zusammen. Beim eigenen GLTFLoader niemals nur das sichtbare Mesh ohne seine Bones übernehmen. Die benannten Objekte heißen cast, area, flight, beam und impact, soweit für die jeweilige ID vorgesehen. Die gleichnamigen Clips steuern auch die Sichtbarkeit über die Gate-Knochen. Die optionalen Metadaten `extras.rise` an Gelenken geben die zeitlich versetzte Entstehung der Zacken, Flammen und Ranken vor. Die Bridge und die Galerie werten diese beim Aufbau aus, der area-Clip selbst bleibt nahtlos.

## Einheiten und Material

Y ist oben. Eine Einheit entspricht einem Meter. Auf dem Boden werden X und Z mit dem Radius skaliert, bei der Zeitkuppel alle drei Achsen. Hüllen und Türme haben ihre Modellgröße bereits in Metern. Wände erstrecken sich lokal entlang X und erhalten den Faktor 2 × hl. Kegel öffnen sich nach −Z mit der Reichweite als einheitlichem Skalierungsfaktor. Strahlen beginnen bei Y = 0 und enden bei Y = 1. Dauer, Schleifenstatus und Dreiecke pro Clip stehen in den JSON-Dateien sowie in `assets/spells/manifest.json`.

Die Modelle verwenden maximal zwei unbeleuchtete Materialien und keine Texturen oder Lichtquellen. Core trägt die deckenden Farben und Facetten. Glow verwendet transparente Vertexfarben. Der Player aktiviert dafür additive Mischung ohne Tiefenschreiben. Die JSON-Eigenschaft frames ist leer, da keine Sprite-Flipbooks verwendet werden. Die GLB-Animationen haben eigene Zeitspuren in Sekunden.
