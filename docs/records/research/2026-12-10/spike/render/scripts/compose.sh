#!/bin/zsh
# Builds the comparison images of the report (600 px wide) from the screenshots of shots.sh.
# Usage: SHOTS=<screenshots> DEST=<docs/records/research/2026-12-10/images> compose.sh   (needs ImageMagick)
set -euo pipefail
SHOTS=${SHOTS:?}
DEST=${DEST:?}
FONT="/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc"
BOLD="/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc"
TMP=$(mktemp -d)
mkdir -p $DEST

# One screen with a caption above it, 290 px wide.
panel() { # src, caption, bg, fg, out
  magick \( -size 290x34 xc:"$3" -font "$FONT" -pointsize 12 -fill "$4" -gravity west \
            -annotate +2+0 "$2" \) \( "$1" -resize 290x \) -append "$5"
}
# A title row above two panels side by side.
pair() { # title, left, right, bg, fg, out
  magick \( -size 600x40 xc:"$4" -font "$BOLD" -pointsize 15 -fill "$5" -gravity west -annotate +5+0 "$1" \) \
         \( "$2" -background "$4" -gravity north -extent 300x \) \( "$3" -background "$4" -gravity north -extent 300x \) \
         -background "$4" -gravity northwest \( -clone 1,2 +append \) -delete 1,2 -append "$6"
}

typeset -A WIDTH=(street "恵比寿の通り (約 1km 幅)" city "街 (約 8km 幅)" region "地域 (約 80km 幅)")
for scale in street city region; do
  for look in light dark; do
    if [[ $look == light ]]; then bg="#FFFFFF"; fg="#16130F"; paper="明るい紙面"; else bg="#16130F"; fg="#F2EDE4"; paper="暗い紙面"; fi
    panel $SHOTS/mapkit-$scale-$look.png "A  Apple の地図 (落ち着いた表示)" $bg $fg $TMP/a.png
    panel $SHOTS/maplibre-$scale-$look.png "B  HINAMI の紙面 (MapLibre)" $bg $fg $TMP/b.png
    pair "${WIDTH[$scale]} · $paper" $TMP/a.png $TMP/b.png $bg $fg $DEST/map-$scale-$look.png
  done
done

# Album: the still maps of 行った土地, light and dark.
for look in light dark; do magick $SHOTS/album-$look.png -crop 1206x1720+0+170 +repage -resize 290x $TMP/album-$look.png; done
pair "アルバムの小さな地図 (上が A、下が B)" $TMP/album-light.png $TMP/album-dark.png "#FFFFFF" "#16130F" $DEST/map-album.png

# Clustering: SwiftUI's Map (pins pile up) and MKMapView (MapKit gathers them), same place.
magick $SHOTS/swiftui-city-light.png -crop 700x760+350+1200 +repage -resize 290x $TMP/s.png
magick $SHOTS/mapkit-city-light.png -crop 700x760+350+1200 +repage -resize 290x $TMP/m.png
panel $TMP/s.png "SwiftUI の Map: まとまらず重なる" "#FFFFFF" "#16130F" $TMP/a.png
panel $TMP/m.png "MKMapView: OS がまとめる" "#FFFFFF" "#16130F" $TMP/b.png
pair "A の、近いピンのまとまり (渋谷と恵比寿のあたり)" $TMP/a.png $TMP/b.png "#FFFFFF" "#16130F" $DEST/map-cluster.png

# Railways in B: JR (paper dash) and other companies (ticks) on the town view; tracks on the street view.
magick $SHOTS/maplibre-city-light.png -crop 780x1170+0+510 +repage -resize 290x $TMP/c.png
magick $SHOTS/maplibre-street-light.png -crop 780x1170+0+750 +repage -resize 290x $TMP/t.png
panel $TMP/c.png "8km: JR は白抜きの破線、私鉄はひげ" "#FFFFFF" "#16130F" $TMP/a.png
panel $TMP/t.png "1km: 線路ごとに描かれ、束になる" "#FFFFFF" "#16130F" $TMP/b.png
pair "B の鉄道の描き方" $TMP/a.png $TMP/b.png "#FFFFFF" "#16130F" $DEST/map-rail.png

# Fonts: the same text drawn by UIKit (named fonts) and by MapLibre (various settings).
# "指定" is MLNIdeographicFontFamilyName in Info.plist (Hiragino Sans).
rows=(
  "fonts-plist-en.png 40 283|UIKit ヒラギノ角ゴ (日本の字形)"
  "fonts-plist-en.png 40 530|UIKit PingFang SC (中国の字形)"
  "fonts-plist-en.png 120 1025|B: 指定あり · 英語の端末"
  "fonts-nokey-en.png 120 1025|B: 指定なし · 英語の端末"
  "fonts-nokey-ja.png 120 1025|B: 指定なし · 日本語の端末"
  "fonts-plist-en.png 120 1300|B: text-font に明朝の名前"
  "fonts-plist-en.png 120 1576|B: text-font に PingFang の名前"
  "fonts-plist-en.png 120 1844|B: text-font に角ゴ W6 の名前"
)
i=0; parts=()
for r in $rows; do
  src=${r%%|*}; cap=${r#*|}; set -- ${=src}
  magick $SHOTS/$1 -crop 780x80+$2+$3 +repage -resize 380x $TMP/g$i.png
  magick \( -size 220x39 xc:white -font "$FONT" -pointsize 11 -fill "#16130F" -gravity west -annotate +5+0 "$cap" \) $TMP/g$i.png +append $TMP/row$i.png
  parts+=($TMP/row$i.png); i=$((i+1))
done
magick \( -size 600x40 xc:white -font "$BOLD" -pointsize 15 -fill "#16130F" -gravity west -annotate +5+0 "B の地名の書体 (骨・直・角で日本と中国の字形を見分ける)" \) \
  \( -size 600x26 xc:white -font "$FONT" -pointsize 11 -fill "#6B6358" -gravity west -annotate +5+0 "指定 = Info.plist の MLNIdeographicFontFamilyName にヒラギノ角ゴ。英数字 (JR 1) は Noto Sans の字形" \) \
  $parts -append $DEST/map-fonts.png

# Where the logo and the credit go when the tab bar and the strip cover the bottom.
typeset -A INSET=(mapkit "A  MKMapView" swiftui "A  SwiftUI の Map" maplibre "B  MapLibre")
parts=()
for e in mapkit swiftui maplibre; do
  magick $SHOTS/inset-$e.png -crop 1206x420+0+1920 +repage -resize 470x $TMP/i-$e.png
  magick \( -size 130x164 xc:white -font "$FONT" -pointsize 12 -fill "#16130F" -gravity west -annotate +5+0 "${INSET[$e]}" \) $TMP/i-$e.png +append $TMP/ir-$e.png
  parts+=($TMP/ir-$e.png)
done
magick \( -size 600x40 xc:white -font "$BOLD" -pointsize 15 -fill "#16130F" -gravity west -annotate +5+0 "ロゴと表示を、タブバーと帯の上に動かせるか" \) $parts -append $DEST/map-inset.png
rm -rf $TMP
# 8-bit full color without alpha: keeps the paper colors exact and the files small.
for f in $DEST/map-*.png; do magick $f -alpha off -depth 8 -strip -define png:compression-level=9 $f; done
ls -1 $DEST/map-*.png
