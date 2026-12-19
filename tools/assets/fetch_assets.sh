#!/usr/bin/env bash
# Lädt die frei nutzbaren (CC0) Rohpakete, aus denen die Spiel-Assets gebaut werden.
# Ziel: $1 (Standard: ./_assets_raw). Danach: python3 -I mkman.py && python3 -I kit.py -- <manifest>
set -euo pipefail
DEST="${1:-_assets_raw}"; mkdir -p "$DEST"; cd "$DEST"
sparse() { # repo dir pfade...
  local repo="$1" dir="$2"; shift 2
  [ -d "$dir" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$repo" "$dir"
  git -C "$dir" config gc.auto 0
  git -C "$dir" sparse-checkout init --cone >/dev/null
  git -C "$dir" sparse-checkout set "$@" >/dev/null
  git -C "$dir" checkout -q
}
# Quaternius (CC0) als OpenUSD: Dorf, Requisiten, Ruinen, Dungeon, Figuren-Rigs
sparse chibifire-stages/quaternius-stage idx-quaternius-stage \
  models/MedievalVillageMegaKit models/FantasyPropsMegaKit models/StylizedNatureMegaKit \
  models/ModularCharacterOutfitsFantasy models/UniversalBaseCharacters models/UltimateMonsters \
  models/UltimateModularRuins models/MedievalDungeon models/ModularDungeon models/UltimateAnimatedAnimals \
  models/EasyEnemy models/AnimatedMonster models/CuteMonsters models/RPGCharacters
# Quaternius (CC0) im Original-glTF: Natur und Animationsbibliothek
sparse tilakpatell/tilakverse-assets idx-tilakverse-assets \
  quaternius/stylized-nature-megakit/glTF quaternius/universal-animation-library quaternius/universal-animation-library-2
# Quaternius (CC0) als GLB mit Animationen: Tiere und einfache Gegner
sparse trebeljahr/quaternius-showcase idx-quaternius-showcase \
  public/glb/easy_enemies_pack public/glb/animals_pack public/glb/rpg_items_pack
# Quaternius Ultimate Monsters (CC0) mit Animationen: Dämon, Blauer Dämon, Ork
[ -d descent-3d-assets ] || git clone -q --depth 1 https://github.com/511action/descent-3d-assets descent-3d-assets
# KayKit von Kay Lousberg (CC0): Skelette mit Animationen, Dungeon- und Möbelteile
for r in KayKit-Character-Pack-Skeletons-1.0 KayKit-Character-Pack-Adventures-1.0 KayKit-Dungeon-Remastered-1.0 KayKit-Furniture-Bits-1.0; do
  [ -d "$r" ] || git clone -q --depth 1 "https://github.com/KayKit-Game-Assets/$r" "$r"
done
echo "Fertig: $(du -sh . | cut -f1)"
