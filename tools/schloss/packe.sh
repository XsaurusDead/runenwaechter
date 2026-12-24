#!/bin/bash
# Fertige Bausätze des Schlosses ins Spiel legen: packe.sh sb hb sm. ZIEL = Ordner aus werk.py, MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
set -e; ZIEL=${ZIEL:?Ordner mit den fertigen Dateien aus werk.py angeben}; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets/schloss"; mkdir -p "$O"
for N in "$@"; do cp "$ZIEL/$N.glb" "$ZIEL/${N}_mobil.glb" "$O/"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$ZIEL/${N^^}_relief.png" 2048 96; python3 -I "$W/schloss/relief.py" "$O/${N}_mobil.glb" "$ZIEL/${N^^}_relief.png" 1024 96; node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/${N}_mobil.glb"; node "$W/arena/stufen.mjs" "$O/${N}_mobil.glb" "$O/${N}_fern.bin"; done
ls -la "$O" | awk '$5 > 0 {printf "%s %d KB  ", $9, $5/1024}'; echo
