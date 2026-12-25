#!/bin/bash
# Fertige Bauten ins Spiel legen: packe.sh <Ebene> <Gruppe> [<Gruppe> …], z. B. packe.sh 2 b2 b2d
# ZIEL = Ordner aus bauglieder.py (backe), MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0. Danach: python3 ../arena/vorrat.py <Ebene>
export FELDER=${FELDER:-0.9,1.0,1.2}
set -e; E=$1; shift; ZIEL=${ZIEL:?Ordner mit den fertigen Dateien angeben}; H=$(cd "$(dirname "$0")/.." && pwd); O=$H/../v2/assets/bauten; mkdir -p "$O"
for g in "$@"; do
  cp "$ZIEL/$g.glb" "$ZIEL/${g}_mobil.glb" "$O/"; node "$(dirname "$0")/zerteile.mjs" "$O/$g.glb" "$O/${g}_mobil.glb"; node "$H/assets/glb_pack.mjs" "$O/$g.glb" "$O/${g}_mobil.glb"
  node "$H/arena/stufen.mjs" "$O/${g}_mobil.glb" "$O/${g}_fern.bin"; GU=0.15 GF=0.1 node "$H/assets/horizont.mjs" "$O/${g}_horizont.bin" "$O/${g}_mobil.glb" "$O/${g}_fern.bin" "" 0.42 0.5
  node "$(dirname "$0")/deckung.mjs" "$O/${g}_mobil.glb" "$O/${g}_fern.bin" "$O/${g}_horizont.bin"   # Löcher in den Stufen: überall unter 5 ‰
done
BAUTEN="$*" node "$H/arena/karte.mjs" "$E"   # Miniaturen für die Weltenkarte
ls -la "$O" | awk 'NR > 3 {printf "%s %d KB  ", $9, $5/1024}'; echo
