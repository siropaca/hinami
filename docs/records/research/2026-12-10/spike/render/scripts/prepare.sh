#!/bin/zsh
# Gets the data the spike reads, from the official sources only, into $DATA (outside the repo):
# - a PMTiles extract of the Protomaps daily basemap build around Tokyo (z0-15, about 410 MB)
# - the Noto Sans glyph PBFs of the Protomaps basemap assets (Latin letters and digits only;
#   kanji and kana are drawn with the iPhone's own font)
# - the railways sorted into JR, Shinkansen and other companies, from the extract's z12 tiles
# - one point per station name, from the extract's z14 tiles
# Needs: brew install pmtiles tippecanoe xcodegen
set -euo pipefail
HERE=${0:A:h}/..
DATA=${DATA:?set DATA to a folder outside the repo}
BUILD=${BUILD:-20261209}
mkdir -p $DATA/tiles $DATA/glyphs $HERE/Generated/Resources

if [[ ! -f $DATA/tiles/kanto.pmtiles ]]; then
  pmtiles extract https://build.protomaps.com/$BUILD.pmtiles $DATA/tiles/kanto.pmtiles \
    --bbox=139.0,34.9,140.5,36.5 --maxzoom=15 --download-threads=8
fi

for fs in "Noto Sans Regular" "Noto Sans Medium"; do
  mkdir -p "$DATA/glyphs/$fs"
  for r in 0-255 256-511 8192-8447 12288-12543 65280-65535; do
    [[ -f "$DATA/glyphs/$fs/$r.pbf" ]] || curl -sf -o "$DATA/glyphs/$fs/$r.pbf" \
      "https://protomaps.github.io/basemaps-assets/fonts/${fs// /%20}/$r.pbf"
  done
done

# MapLibre Native asks for a font stack as one name joined by commas ("A,B"), and the Protomaps
# assets only have single fonts. The stacks whose first font is a local Japanese font get the
# Noto Sans glyphs under the joined name (the local font draws the kanji and kana).
for stack in "Hiragino Mincho ProN W3" "PingFang SC Regular" "Hiragino Sans W6"; do
  mkdir -p "$DATA/glyphs/$stack,Noto Sans Regular"
  cp "$DATA/glyphs/Noto Sans Regular/"*.pbf "$DATA/glyphs/$stack,Noto Sans Regular/"
done

tippecanoe-decode -z12 -Z12 -l roads $DATA/tiles/kanto.pmtiles 2>/dev/null \
  | python3 -I $HERE/scripts/extract_rail.py $DATA/tiles/rail.geojson
tippecanoe-decode -z14 -Z14 -l pois $DATA/tiles/kanto.pmtiles 2>/dev/null \
  | python3 -I $HERE/scripts/extract_stations.py $DATA/tiles/stations.geojson

# Cormorant Garamond (the pins' numbers) from the repo's installed mock dependencies (pnpm install).
cp "$(find $HERE/../../../../../node_modules/.pnpm -path '*cormorant-garamond*' -name CormorantGaramond_500Medium.ttf | head -1)" \
  $HERE/Generated/Resources/

node $HERE/style/make-style.mjs
# The repo's formatting (the git hook checks it).
(cd $HERE/../../../../.. && pnpm exec biome format --write $HERE/style/hinami-light.json $HERE/style/hinami-dark.json >/dev/null)
