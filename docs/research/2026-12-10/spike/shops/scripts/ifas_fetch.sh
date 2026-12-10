#!/bin/sh
# Download every municipality's open data file of the MHLW food sanitation system, one per second.
out="$1"; shift
for c in $(echo "$1" | tr ',' ' '); do
  if [ ! -s "$out/$c.csv" ]; then
    curl -s -A "Mozilla/5.0 hinami-research" -o "$out/$c.csv" "https://i2fas.mhlw.go.jp/faspub/page/opendatadownload.jsp?param=${c}_food_business_all.csv"
    sleep 1
  fi
done
echo done
