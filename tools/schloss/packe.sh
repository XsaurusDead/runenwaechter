#!/bin/bash
# Fertige Bausätze des Schlosses ins Spiel legen: packe.sh sb hb sm. MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
# ZIEL = Ordner des Laufs „python3 <kit>.py back“, ZIEL_MOBIL = Ordner des Laufs mit MOBIL=1 (eigene Netze und Bilder für die Brille, eigene Fernliste <kit>_mobil_fern.bin).
# Ohne ZIEL_MOBIL gilt das Netz aus ZIEL für beide (SD).
set -e; ZIEL=${ZIEL:?Ordner mit den fertigen Dateien aus werk.py angeben}; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets/schloss"; mkdir -p "$O"; M=${ZIEL_MOBIL:-$ZIEL}
for N in "$@"; do
  cp "$ZIEL/$N.glb" "$O/"; cp "$M/${N}_mobil.glb" "$O/"; [ $N = sb ] && { python3 -I "$W/schloss/tuerkern.py" "$O/sb.glb" "$ZIEL/SB_farbe.png"; python3 -I "$W/schloss/tuerkern.py" "$O/sb_mobil.glb" "$M/SB_farbe.png"; }; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$ZIEL/${N^^}_relief.png" 2048 96; python3 -I "$W/schloss/relief.py" "$O/${N}_mobil.glb" "$M/${N^^}_relief.png" 1024 96; node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/${N}_mobil.glb"
  if [ "$M" = "$ZIEL" ]; then node "$W/arena/stufen.mjs" "$O/${N}_mobil.glb" "$O/${N}_fern.bin"; else node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"; node "$W/arena/stufen.mjs" "$O/${N}_mobil.glb" "$O/${N}_mobil_fern.bin"; fi
done
ls -la "$O" | awk '$5 > 0 {printf "%s %d KB  ", $9, $5/1024}'; echo
