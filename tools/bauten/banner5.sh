#!/bin/bash
# Banner der Schwarzen Festung sauber neu malen: banner5.sh <kit> …  (b5 b5f), nach dem Packen, genau einmal je gebackenem Kit
# (die Banner ziehen im Bild um; ein zweiter Lauf fände sie am neuen Platz). MESHOPT = Ordner von meshoptimizer
set -e; H=$(cd "$(dirname "$0")" && pwd); A=$H/../../v2/assets; export MESHNEU=${MESHNEU:-$MESHOPT}
for k in "$@"; do Z=$(mktemp -d); mkdir "$Z/pc" "$Z/mo"
  for q in "pc $k" "mo ${k}_mobil"; do set -- $q; MESHOPT=$MESHOPT/meshopt_decoder.module.js node "$H/naht.mjs" aus "$A/bauten/$2.glb" "$Z/$1" > /dev/null; node "$H/banner5.mjs" stoff "$A/bauten/$2.glb" "$Z/$1"; done
  python3 -I "$H/banner5.py" "$Z/pc" "$Z/mo" "$A/fein/${k}_farbe.avif" "$Z/fein.avif"
  node "$H/banner5.mjs" ein "$A/bauten/$k.glb" "$Z/pc.glb" "$Z/pc"; node "$H/banner5.mjs" ein "$A/bauten/${k}_mobil.glb" "$Z/mo.glb" "$Z/mo"
  cp --remove-destination "$Z/pc.glb" "$A/bauten/$k.glb"; cp --remove-destination "$Z/mo.glb" "$A/bauten/${k}_mobil.glb"; cp --remove-destination "$Z/fein.avif" "$A/fein/${k}_farbe.avif"; rm -r "$Z"
done
node "$H/../assets/feinorte.mjs"   # Lage der feinen Bilder in den PC-Modellen neu eintragen
