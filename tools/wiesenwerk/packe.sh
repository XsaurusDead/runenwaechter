#!/bin/bash
# Objekte der Wiese (Ebene 1, assets/wiesenwerk*.glb) bauen und ins Spiel legen.
#   Backen:   ZIEL=<Ordner PC> python3 wiese.py back        und        MOBIL=1 ZIEL=<Ordner Brille> python3 wiese.py back        (Blender als Python-Modul bpy)
#   Packen:   MESHOPT=… MESHNEU=… bash packe.sh <Ordner PC> <Ordner Brille>          MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
# Danach bildgeprüfte Fernlisten: tools/assets/bildstufen.mjs (Brille 8,15,26 m mit LAMBDA 14,16,16 · PC 18,46,90 m mit 0.4,0.4,0.5), siehe Kopf der Datei;
#   dazu Horizont (Brille): rechne … 60,90, LAMBDA 14,14, dann node ../assets/fern2horizont.mjs auswahl.bin wiesenwerk_mobil_horizont.bin
set -e; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets"
for q in "$1|wiesenwerk|2048" "$2|wiesenwerk_mobil|1024"; do IFS='|' read -r Z N G <<< "$q"
  cp "$Z/$N.glb" "$O/$N.glb"; python3 -I "$W/wiesenwerk/halbiere.py" "$O/$N.glb"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$Z/WS_relief.png" $G 96
  if [ $N = wiesenwerk ]; then node "$W/assets/glb_pack.mjs" "$O/$N.glb"; else node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/$N.glb"; fi; node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"
done; ls -la "$O"/wiesenwerk*
