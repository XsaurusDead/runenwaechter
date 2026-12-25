#!/bin/bash
# Fundstücke des Höllenschlunds (Ebene 5, assets/glutwerk*.glb) bauen und ins Spiel legen.
#   Backen:   ZIEL=<Ordner PC> python3 glut.py back        und        MOBIL=1 ZIEL=<Ordner Brille> python3 glut.py back        (Blender als Python-Modul bpy)
#   Packen:   MESHOPT=… MESHNEU=… bash packe.sh <Ordner PC> <Ordner Brille>          MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
# Danach bildgeprüfte Fernlisten: tools/assets/bildstufen.mjs, Entfernungen wie GRENZEN in v2/js/glutthron.js, siehe Kopf der Datei
set -e; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets"
for q in "$1|glutwerk|2048" "$2|glutwerk_mobil|1024"; do IFS='|' read -r Z N G <<< "$q"; [ -f "$Z/$N.glb" ] || continue
  cp --remove-destination "$Z/$N.glb" "$O/$N.glb"; python3 -I "$W/schloss/glutrand.py" "$O/$N.glb" "$Z/HG_glut.png"; python3 -I "$W/wiesenwerk/halbiere.py" "$O/$N.glb"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$Z/HG_relief.png" $G 96
  if [ $N = glutwerk ]; then node "$W/assets/glb_pack.mjs" "$O/$N.glb"; else node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/$N.glb"; fi; node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"
done; ls -la "$O"/glutwerk*
