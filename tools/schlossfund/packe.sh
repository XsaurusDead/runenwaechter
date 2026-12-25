#!/bin/bash
# Fundstücke des Schlosses (assets/schloss/fs*.glb) bauen und ins Spiel legen.
#   Backen:   ZIEL=<Ordner PC> python3 fund.py back        und        MOBIL=1 ZIEL=<Ordner Brille> python3 fund.py back        (Blender als Python-Modul bpy)
#   Packen:   MESHOPT=… MESHNEU=… bash packe.sh <Ordner PC> <Ordner Brille>          MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
# Danach bildgeprüfte Fernlisten: tools/assets/bildstufen.mjs, Entfernungen des Schlosses (Brille 6, 10 m · PC 9, 15 m), siehe Kopf der Datei
# Zimmerpflanzen (assets/schloss/zp*.glb, zimmer.py): dasselbe mit vorangestelltem BAU=zp
set -e; K=${BAU:-fs}; V=${K^^}; [ $K = zp ] && { G1=1024; G2=512; } || { G1=2048; G2=1024; }; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets/schloss"
for q in "$1|$K|$G1" "$2|${K}_mobil|$G2"; do IFS='|' read -r Z N G <<< "$q"; [ -f "$Z/$N.glb" ] || continue
  cp --remove-destination "$Z/$N.glb" "$O/$N.glb"; python3 -I "$W/schloss/glutrand.py" "$O/$N.glb" "$Z/${V}_glut.png"; python3 -I "$W/wiesenwerk/halbiere.py" "$O/$N.glb"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$Z/${V}_relief.png" $G 96
  if [ $N = $K ]; then node "$W/assets/glb_pack.mjs" "$O/$N.glb"; else node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/$N.glb"; fi; node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"
done; ls -la "$O"/$K*
