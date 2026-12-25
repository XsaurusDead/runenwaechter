#!/bin/bash
# Kacheln im Putz und Helligkeitssprünge an den Feldgrenzen beseitigen: naht.sh <kit.glb> …   nach jedem Backen, vor dem Packen; MESHOPT wie in naht.mjs
set -e; H=$(cd "$(dirname "$0")" && pwd)
for f in "$@"; do Z=$(mktemp -d); node "$H/naht.mjs" aus "$f" "$Z" > /dev/null; python3 -I "$H/naht.py" "$Z" schreiben; python3 -I "$H/nahtweb.py" "$Z"; node "$H/naht.mjs" ein "$f" "$Z"; rm -r "$Z"; done
