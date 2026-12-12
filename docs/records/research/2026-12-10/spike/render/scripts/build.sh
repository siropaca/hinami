#!/bin/zsh
# Generates the Xcode project (next to project.yml, ignored by git) and builds the app for the
# iOS simulator into $OUT.
set -euo pipefail
HERE=${0:A:h}/..
OUT=${OUT:?set OUT to a folder outside the repo}
CONFIGURATION=${CONFIGURATION:-Debug}
mkdir -p $OUT
xcodegen generate --spec $HERE/project.yml --quiet
xcodebuild -project $HERE/HinamiMapSpike.xcodeproj -scheme HinamiMapSpike -configuration $CONFIGURATION \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath $OUT/DerivedData build -quiet "$@"
echo "$OUT/DerivedData/Build/Products/$CONFIGURATION-iphonesimulator/HinamiMapSpike.app"
