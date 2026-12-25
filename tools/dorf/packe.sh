#!/bin/bash
# Dorf der Ebene 1 (Häuser, Wachtürme, Turmruine) bauen und ins Spiel legen.
#   Backen:   ZIEL=<Ordner PC> python3 dorf.py back        und        MOBIL=1 ZIEL=<Ordner Brille> python3 dorf.py back        (Blender als Python-Modul bpy, je 30 bis 60 min)
#   Packen:   MESHOPT=… MESHNEU=… bash packe.sh <Ordner PC> <Ordner Brille>          MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
#   Baupläne: python3 jsbau.py ../../v2/js/dorf.js           schreibt PLAN aus plan.py neu
# Danach bildgeprüfte Fernlisten: tools/assets/bildstufen.mjs (Brille 8,15,26 m · PC 18,46,90 m), siehe Kopf der Datei
set -e; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets"; T=$(mktemp -d)
for q in "$1|dorf|2048" "$2|dorf_mobil|1024"; do IFS='|' read -r Z N G <<< "$q"
  cp "$Z/$N.glb" "$T/$N.glb"; WEG=1 python3 "$W/dorf/innenblatt.py" "$T/$N.glb"; python3 "$W/dorf/eckschnitt.py" "$T/$N.glb"; cp "$T/$N.glb" "$O/$N.glb"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$Z/NH_relief.png" $G 96
  if [ $N = dorf ]; then node "$W/assets/glb_pack.mjs" "$O/$N.glb"; else node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/$N.glb"; fi; node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"
done; rm -rf "${T:?}"; ls -la "$O"/dorf*
