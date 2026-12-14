#!/usr/bin/env bash
# Optimise v4 room GLBs: export/<set>.glb -> public/models/room/<set>.glb
# Needs @gltf-transform/cli v4 on PATH (or GLTF_TRANSFORM=/path/to/gltf-transform).
# Steps: weld -> WebP (colour/ORM q85, normals q92) -> meshopt (quantised).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../public/models/room"
gt="${GLTF_TRANSFORM:-gltf-transform}"
mkdir -p "$out"
for src in "$here"/export/${1:-*}.glb; do
  name="$(basename "$src")"
  tmp="$(mktemp -d)"
  "$gt" weld "$src" "$tmp/a.glb" >/dev/null
  "$gt" webp "$tmp/a.glb" "$tmp/b.glb" --slots "{baseColorTexture,metallicRoughnessTexture,emissiveTexture}" --quality 85 >/dev/null
  "$gt" webp "$tmp/b.glb" "$tmp/c.glb" --slots "normalTexture" --quality 92 >/dev/null
  "$gt" meshopt "$tmp/c.glb" "$out/$name" --level medium >/dev/null
  node "$here/pack.mjs" "$out/$name"
  printf "%-16s raw %8d  shipped %8d\n" "$name" "$(stat -c %s "$src")" "$(stat -c %s "$out/$name")"
  rm -rf "$tmp"
done
