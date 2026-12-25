#!/bin/bash
# Kronen der Bäume und Büsche von Ebene 1 (assets/laubwerk*.glb) neu bauen und ins Spiel legen.
#   MESHOPT=… bash baue.sh <Arbeitsordner>        braucht Blender als Python-Modul (bpy), numpy, scipy, scikit-image, Pillow; MESHOPT = Pfad zu meshoptimizer 0.22
# 1. dump.mjs liest die alten Kronen aus dem Morgenhain-Kit und dem Zusatzkit w1 (Lage, Größe und Farbe der Klumpen geben die Form vor)
# 2. bild.py malt Laub, Blüten und Tannenzweige (2048²) samt Relief, dazu die Umrisse der Zweige (zweige.json)
# 3. kronen.py baut je Baum nah, _mittel und _fern samt Listen für Weitstufe und Horizont, für PC und Brille
set -e; H="$(cd "$(dirname "$0")" && pwd)"; A="$H/../../v2/assets"; Z="$1"; mkdir -p "$Z"; R='Oak|Birch|Cherry|CommonTree|TallThick|TwistedTree|Pine|Bloom|Briar|Hedge|Bush|Apfelbaum'
[ -f "$Z/alt.json" ] || { node "$H/dump.mjs" "$A/morgenhain.glb" "$R" "$Z/a.json"; node "$H/dump.mjs" "$A/lebenswelt/w1.glb" "$R" "$Z/b.json"; python3 -c "import json,sys; a=json.load(open(sys.argv[1])); a.update(json.load(open(sys.argv[2]))); json.dump(a,open(sys.argv[3],'w'))" "$Z/a.json" "$Z/b.json" "$Z/alt.json"; }
[ -f "$Z/laub.webp" ] || { python3 "$H/bild.py" "$Z"; python3 -c "
import sys; from PIL import Image; z=sys.argv[1]
I=Image.open(z+'/laub_farbe.png'); I.save(z+'/laub.webp',quality=88,method=6); I.resize((1024,1024),Image.LANCZOS).save(z+'/laub_mobil.webp',quality=86,method=6); Image.open(z+'/laub_relief.png').resize((1024,1024),Image.LANCZOS).save(z+'/laub_relief.webp',quality=92,method=6)" "$Z"; }
KIT=pc python3 "$H/kronen.py" "$Z/alt.json" "$Z/zweige.json" "$Z/laubwerk.glb" & KIT=mobil python3 "$H/kronen.py" "$Z/alt.json" "$Z/zweige.json" "$Z/laubwerk_mobil.glb"; wait
for g in laubwerk laubwerk_mobil; do cp "$Z/$g.glb" "$Z/${g}_fern.bin" "$A/"; node "$H/../assets/glb_pack.mjs" '--ordnung=_(fern|rand)$' "$A/$g.glb"; done; cp "$Z/laubwerk_mobil_horizont.bin" "$A/"; ls -la "$A"/laubwerk*
