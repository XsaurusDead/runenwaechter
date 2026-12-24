#!/bin/bash
# Statuen der Kampfarenen 2, 3 und 5: figuren.sh <Nr> nimmt die alten, groben Statuen aus a<Nr>.glb, a<Nr>_mobil.glb, a<Nr>_fern.bin und a<Nr>_rueck.bin heraus.
# Nötig nach jedem packe.sh <Nr>, aber erst nach karte.mjs (die Miniaturen der Weltenkarte brauchen die alten Statuen). Mehrfach aufrufen schadet nicht.
# NEU=<Ordner>: Statuen dazu neu rechnen (figuren<Nr>.py, Python mit numpy, scipy, numba, scikit-image, fast_simplification, xatlas, embreex, Pillow; etwa 3 Minuten) und samt Fernstufen einlegen
# MESHOPT/MESHNEU = Pfad zu meshoptimizer 0.22 / ab 1.0
set -e; H=$(cd "$(dirname "$0")" && pwd); Z=$H/../../v2/assets/arena; N=$1
case $N in
  2) K=(AR2_Ritter:-1.5,1.5,-0.35,1.5,6.2,2.4:-0.3,1.3,1.35,0.3,2.0,1.7:-1.8,4.2,-0.1,-0.9,5.4,0.4:0.9,4.2,-0.1,1.8,5.4,0.4);;
  3) K=(AR3_Ofen:-2.62,1.4,-0.2,2.62,6.2,2.6 AR3_Koenig:-1.7,1.5,-0.25,1.7,6.4,2.6);;
  5) K=(AR5_Waechter:-4.9,1.6,-2.4,4.9,9.8,3.2:-0.35,0.2,-1.85,1.95,2.95,1.0);;
  *) echo "Arena $N hat keine eigenen Statuen"; exit 1;;
esac
node "$H/figurraus.mjs" "$Z" "$N" "${K[@]}"
[ -z "$NEU" ] && exit 0
mkdir -p "$NEU"; (cd "$H" && AUS="$NEU" python3 "figuren$N.py")
for a in "" _mobil; do cp "$NEU/a${N}_figuren$a.glb" "$Z/"; node "$H/../assets/glb_pack.mjs" "$Z/a${N}_figuren$a.glb"; node "$H/stufen.mjs" "$Z/a${N}_figuren$a.glb" "$Z/a${N}_figuren${a}_fern.bin"; done
