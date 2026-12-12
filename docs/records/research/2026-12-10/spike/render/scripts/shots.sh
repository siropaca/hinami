#!/bin/zsh
# Installs the built app on a simulator and takes the screenshots of the comparison:
# A (MapKit) and B (MapLibre) at three widths, on light and dark paper, the album's still maps,
# the font check, and where the logo and the credit go above a bottom bar.
# Usage: SIM=<udid> DATA=<data folder> SHOTS=<out folder> APP=<.app> shots.sh [all|maps|swiftui|album|fonts|inset]
set -euo pipefail
SIM=${SIM:?simulator udid}
DATA=${DATA:?data folder from prepare.sh}
SHOTS=${SHOTS:?folder for the screenshots}
APP=${APP:?the built .app}
ONLY=${1:-all}
BUNDLE=local.spike.HinamiMapSpike
WAIT=${WAIT:-10}
mkdir -p $SHOTS

xcrun simctl bootstatus $SIM -b >/dev/null
xcrun simctl status_bar $SIM override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl install $SIM $APP

shot() { # name, appearance, args...
  local name=$1 look=$2; shift 2
  xcrun simctl ui $SIM appearance $look
  xcrun simctl terminate $SIM $BUNDLE 2>/dev/null || true
  xcrun simctl launch $SIM $BUNDLE -data $DATA "$@" >/dev/null
  sleep $WAIT
  xcrun simctl io $SIM screenshot --type=png $SHOTS/$name.png >/dev/null 2>&1
  echo "$SHOTS/$name.png"
}

if [[ $ONLY == all || $ONLY == maps ]]; then
  for look in light dark; do
    dark=$([[ $look == dark ]] && echo YES || echo NO)
    for scale in street city region; do
      shot mapkit-$scale-$look $look -engine mapkit -scale $scale -dark $dark
      shot maplibre-$scale-$look $look -engine maplibre -scale $scale -dark $dark
    done
  done
fi
if [[ $ONLY == all || $ONLY == swiftui ]]; then
  shot swiftui-city-light light -engine swiftui -scale city -dark NO
fi
if [[ $ONLY == all || $ONLY == album ]]; then
  for look in light dark; do
    dark=$([[ $look == dark ]] && echo YES || echo NO)
    WAIT=20 shot album-$look $look -screen album -dark $dark
  done
  cp "$(xcrun simctl get_app_container $SIM $BUNDLE data)"/Documents/album-*.png $SHOTS/
fi
if [[ $ONLY == all || $ONLY == fonts ]]; then
  # With the Info.plist key (Hiragino Sans), on an iPhone set to English.
  shot fonts-plist-en light -screen fonts -dark NO -AppleLanguages "(en)"
  # Without the key: the same app with MLNIdeographicFontFamilyName deleted, English and Japanese.
  NOKEY=$(mktemp -d)
  cp -R $APP $NOKEY/
  /usr/libexec/PlistBuddy -c "Delete :MLNIdeographicFontFamilyName" $NOKEY/${APP:t}/Info.plist
  codesign --force --deep --sign - $NOKEY/${APP:t} 2>/dev/null
  xcrun simctl install $SIM $NOKEY/${APP:t}
  shot fonts-nokey-en light -screen fonts -dark NO -AppleLanguages "(en)"
  shot fonts-nokey-ja light -screen fonts -dark NO -AppleLanguages "(ja)"
  xcrun simctl install $SIM $APP
  rm -rf $NOKEY
fi
if [[ $ONLY == all || $ONLY == inset ]]; then
  # A 150 pt bar stands in for the tab bar and the strip of the current meal.
  for engine in mapkit swiftui maplibre; do
    shot inset-$engine light -engine $engine -scale city -dark NO -bottomInset 150
  done
fi
