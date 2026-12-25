#!/bin/bash
# Dorf der Ebene 1 (Häuser, Wachtürme, Turmruine) bauen und ins Spiel legen.
#   Backen:   ZIEL=<Ordner PC> python3 dorf.py back        und        MOBIL=1 ZIEL=<Ordner Brille> python3 dorf.py back        (Blender als Python-Modul bpy, je 30 bis 60 min)
#   Packen:   MESHOPT=… MESHNEU=… bash packe.sh <Ordner PC> <Ordner Brille>          MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
#   Baupläne: python3 jsbau.py ../../v2/js/dorf.js           schreibt PLAN aus plan.py neu
# Danach (<K> = dorf oder dorf_mobil, <Z> = Ordner mit NH_farbe/relief/glut.png):
#   1. Fernplatten:    node ../assets/netzdump.mjs <K>.glb . netze.json · node ../assets/netzdump.mjs <K>.glb '^NH_(D_|T_Kranz|S_Ecke)' teile.json · python3 platten.py teile.json <Z>/NH_farbe.png netze.json <Z>/NH_farbe.png <Z>/NH_relief.png <Z>/NH_glut.png 56 1.125 platten
#                      (PC: 80 1.0625) · node platten.mjs <K>.glb platten <K>.glb platten_fern.bin
#   2. Fernlisten:     VON='^NH_S_Ecke$=1,0,0;0,0,1 ^NH_T_Kranz$=0,0,1 ^NH_D_=0,0.7,0.7;0,-1,0' MEHR=platten_fern.bin TEIL=i/n node ../assets/bildstufen.mjs rechne …
#                      Brille 8,15,26 m · PC 18,46,90 m, wählen mit SPIEL='^NH_(D_|S_Ecke|T_Kranz)=1,1,8' und LAMBDA 13,16,16 (PC 3,4,4)
#   3. Horizont (Brille): dasselbe mit 60,90 und LAMBDA 14,14, dann node ../assets/fern2horizont.mjs auswahl.bin <K>_horizont.bin
set -e; W="$(cd "$(dirname "$0")/.." && pwd)"; O="$W/../v2/assets"; T=$(mktemp -d)
for q in "$1|dorf|2048" "$2|dorf_mobil|1024"; do IFS='|' read -r Z N G <<< "$q"
  cp "$Z/$N.glb" "$T/$N.glb"; WEG=1 python3 "$W/dorf/innenblatt.py" "$T/$N.glb"; python3 "$W/dorf/eckschnitt.py" "$T/$N.glb"; cp "$T/$N.glb" "$O/$N.glb"; python3 -I "$W/schloss/relief.py" "$O/$N.glb" "$Z/NH_relief.png" $G 96
  if [ $N = dorf ]; then node "$W/assets/glb_pack.mjs" "$O/$N.glb"; else node "$W/assets/glb_pack.mjs" "$O/$N.glb" "$O/$N.glb"; fi; node "$W/arena/stufen.mjs" "$O/$N.glb" "$O/${N}_fern.bin"
done; rm -rf "${T:?}"; ls -la "$O"/dorf*
