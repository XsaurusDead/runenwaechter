#!/bin/bash
# Danach: python3 glutnach.py <Nr> (Leuchtbild glätten), MESHOPT=… node karte.mjs <Nr> (Miniaturen für die Weltenkarte, nicht für Ebene 4) dann bash figuren.sh <Nr> (Arenen 2, 3, 5: alte Statuen heraus) und python3 vorrat.py <Nr>
# Fertige Arena ins Spiel legen: packe.sh <Nr> (GLB packen, Bodenbilder als WebP). ZIEL = Ordner aus werk.py/boden.py, MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
set -e; N=$1; ZIEL=${ZIEL:?Ordner mit den fertigen Dateien aus werk.py angeben}; O=$(cd "$(dirname "$0")/../.." && pwd)/v2/assets/arena; mkdir -p "$O"
if [ -z "$NURBODEN" ]; then cp "$ZIEL/a$N.glb" "$ZIEL/a${N}_mobil.glb" "$O/"; node "$(dirname "$0")/../assets/glb_pack.mjs" "$O/a$N.glb" "$O/a${N}_mobil.glb"; node "$(dirname "$0")/stufen.mjs" "$O/a${N}_mobil.glb" "$O/a${N}_fern.bin"; fi
python3 - "$ZIEL" "$O" "$N" <<'PY'
import sys; from PIL import Image; Z, O, N = sys.argv[1:]
for art, q, klein in (('farbe', 84, None), ('relief', 88, 1024), ('glut', 84, 1024)):
    im = Image.open(f'{Z}/boden{N}_{art}.png').convert('RGB'); im.save(f'{O}/boden{N}_{art}.webp', quality=q, method=6)
    if klein: im.resize((klein, klein), Image.LANCZOS).save(f'{O}/boden{N}_{art}_mobil.webp', quality=q, method=6)
PY
ls -la "$O" | awk -v n="$N" '$9 ~ n {printf "%s %d KB  ", $9, $5/1024}'; echo
