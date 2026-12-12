#!/bin/zsh
# Screenshot one concept of the sketch page with headless Chrome (every phone drawn full length).
# Usage: shoot.sh <concept key> <out.png> [light|dark] [big]
# Needs the docs-design server (python3 -m http.server 4175 --directory docs/design).
set -e
key=$1; out=$2; theme=${3:-light}; big=${4:+&big=1}
profile=$(mktemp -d)
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$profile" --window-size=1400,${H:-2600} --virtual-time-budget=12000 \
  --screenshot="$out" "http://127.0.0.1:4175/sketches/2026-12-09-unranked/index.html?only=$key&theme=$theme&tall=1$big" 2>/dev/null
rm -rf "$profile"
echo "$out"
