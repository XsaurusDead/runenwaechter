#!/bin/bash
# figurflick.sh <pc.glb> <quest_mobil.glb> [<pc.glb> <quest_mobil.glb> …] – prüft, ob jeder Texturpunkt der leichten Figur noch dieselbe Körperstelle zeigt wie am PC,
# und malt die falschen in der Farbe der richtigen Stelle nach (Netz und Gewichte bleiben gleich). Nach jeder Vereinfachung einer Figur ausführen.
# Braucht MESHOPT (Ordner von meshoptimizer), python3 mit numpy, scipy und Pillow.
cd "$(dirname "$0")" && H=$PWD && cd - > /dev/null; Z=$(mktemp -d)
while [ $# -ge 2 ]; do n=$(basename "$2" _mobil.glb); node "$H/uvflick.mjs" aus "$1" "$2" "$Z/$n" && python3 "$H/uvflick.py" "$Z/$n"; if ls "$Z/$n"/neu_*.webp > /dev/null 2>&1; then node "$H/uvflick.mjs" ein "$2" "$Z/$n/fertig.glb" "$Z/$n" && cp "$Z/$n/fertig.glb" "$2"; fi; shift 2; done
