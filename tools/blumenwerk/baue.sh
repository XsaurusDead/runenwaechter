#!/bin/bash
# Blumen, Klee, Farne und Blattpflanzen von Ebene 1 (assets/blumenwerk*.glb) neu bauen und ins Spiel legen.
#   MESHOPT=… bash baue.sh <Arbeitsordner>        braucht numpy, scipy, Pillow; MESHOPT = Pfad zu meshoptimizer 0.22
# 1. bild.py malt Blütenblätter, Blätter, Halm und Stiel als helle Zeichnung (1024², Brille 512²); die Farbe kommt aus den Ecken
# 2. blumen.py baut je Pflanze nah, _mittel und _fern, für PC und Brille. Die _fern.bin ist leer: alle Stufen sind eigene Netze
set -e; H="$(cd "$(dirname "$0")" && pwd)"; A="$H/../../v2/assets"; Z="$1"; mkdir -p "$Z"
[ -f "$Z/blumen.webp" ] || python3 "$H/bild.py" "$Z"
KIT=pc python3 "$H/blumen.py" "$Z" "$Z/blumenwerk.glb" & KIT=mobil python3 "$H/blumen.py" "$Z" "$Z/blumenwerk_mobil.glb"; wait
for g in blumenwerk blumenwerk_mobil; do cp "$Z/$g.glb" "$A/"; node "$H/../assets/glb_pack.mjs" '--ordnung=_fern$' "$A/$g.glb"; printf '\4\0\0\0[]  ' > "$A/${g}_fern.bin"; done; ls -la "$A"/blumenwerk*
