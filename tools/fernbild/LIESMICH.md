# Fernstufen im Bild prüfen und verbessern

Die Werkzeuge laden das Spiel (Brillen-Fassung) und zeichnen jeden Baustein allein, genau mit den Stoffen des Spiels, also **einseitig**. Prüfer, die beidseitig zeichnen, übersehen Löcher.

Vorher das Projekt ausliefern (`python3 -m http.server 8773` im Wurzelordner) und `PORT=8773` angeben. `LV` ist die Ebene, `STUFEN` sind die Grenzen aus dem Spiel (`stadt4.js`, `world2.js`, …).

| Werkzeug | Zweck |
|---|---|
| `fernfarbe.cjs` | misst je Baustein und Stufe, wie stark Farbe und Form vom vollen Modell abweichen (Felder von 4×4 Bildpunkten, 16 Blicke) |
| `farbstufen.cjs` | rechnet Listen neu, mit starkem Gewicht auf den Eckfarben, und wählt nach dem Bild aus. Braucht `MESHOPT` = Ordner von `meshoptimizer` 1.x |
| `teilwahl.cjs` | bestes Verfahren für Gebäude: misst jedes zusammenhängende Bauteil in jeder Fassung (alle Stufen und neu vereinfacht) und nimmt je Bauteil die, die am wenigsten falsch aussieht je Dreieck. Braucht `MESHOPT` wie oben |
| `unsichtbar.cjs` | streicht Dreiecke, die man aus 168 Richtungen nie sieht, mit Gegenprobe im Bild |
| `setzliste.mjs` | schreibt ausgewählte Listen in eine `_fern.bin` oder `_horizont.bin` |

Beispiel: `PORT=8773 LV=4 VAR=glutsand NAMEN='^B4_' node tools/fernbild/fernfarbe.cjs`
