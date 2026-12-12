#!/bin/sh
# Retry the Overpass request with exponential backoff (the public server is often at capacity).
q="$1"; out="$2"; wait=30
for i in 1 2 3 4 5 6 7; do
  for u in https://overpass-api.de/api/interpreter https://overpass.private.coffee/api/interpreter; do
    curl -s -m 300 -A hinami-research --data-urlencode "data@$q" "$u" > "$out.tmp"
    if head -c 20 "$out.tmp" | grep -q '^{'; then mv "$out.tmp" "$out"; echo "ok $u try=$i"; exit 0; fi
    echo "fail $u try=$i: $(head -c 60 "$out.tmp" | tr '\n' ' ')"
  done
  sleep $wait; wait=$((wait * 2))
done
exit 1
