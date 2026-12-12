"""List OSM food places (5 study areas) that have no Overture place with a similar name within 120 m.

Usage: python pick_osm_only.py <osm_points_all.json> <overture_jp.parquet> <out.csv>
These are shops the main open data source (Overture) misses, with an independent position from OSM.
"""
import csv
import json
import math
import random
import re
import sys
import unicodedata

import duckdb

FOOD = {"restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court"}
SHOP = {"bakery", "pastry", "confectionery", "coffee", "tea", "deli", "alcohol", "wine"}


def norm(s: str) -> str:
    """Normalize a name for loose comparison."""
    s = unicodedata.normalize("NFKC", s or "").lower()
    s = "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in s)
    return re.sub(r"[\s\W_]+", "", s)


def similar(a: str, b: str) -> bool:
    """True when one normalized name contains the other or they share most bigrams."""
    a, b = norm(a), norm(b)
    if not a or not b:
        return False
    if len(a) >= 2 and len(b) >= 2 and (a in b or b in a):
        return True
    ga = {a[i:i + 2] for i in range(len(a) - 1)}
    gb = {b[i:i + 2] for i in range(len(b) - 1)}
    return bool(ga and gb) and 2 * len(ga & gb) / (len(ga) + len(gb)) >= 0.5


def dist(lat1, lon1, lat2, lon2) -> float:
    """Approximate distance in meters."""
    x = math.radians(lon2 - lon1) * math.cos(math.radians((lat1 + lat2) / 2))
    y = math.radians(lat2 - lat1)
    return 6371000 * math.hypot(x, y)


def main(osm_path: str, ov_path: str, out: str) -> None:
    """Write OSM-only food places with name, tags and position."""
    els = json.load(open(osm_path))["elements"]
    con = duckdb.connect()
    con.execute(f"CREATE VIEW p AS SELECT names.primary AS n, names.common AS c, lat, lon FROM read_parquet('{ov_path}')")
    picked = []
    for e in els:
        t = e.get("tags", {})
        kind = t.get("amenity") if t.get("amenity") in FOOD else t.get("shop") if t.get("shop") in SHOP else None
        name = t.get("name:ja") or t.get("name")
        if not kind or not name or "brand" in t:
            continue
        lat = e.get("lat") or e.get("center", {}).get("lat")
        lon = e.get("lon") or e.get("center", {}).get("lon")
        if lat is None:
            continue
        d = 0.0013
        near = con.execute(
            "SELECT n, c, lat, lon FROM p WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?",
            [lat - d, lat + d, lon - d * 1.25, lon + d * 1.25]).fetchall()
        names = [name, t.get("name", ""), t.get("name:en", "")]
        hit = False
        for n, c, la, lo in near:
            cands = [n or ""] + list((c or {}).values())
            if dist(lat, lon, la, lo) <= 120 and any(similar(x, y) for x in names if x for y in cands if y):
                hit = True
                break
        if not hit:
            addr = "".join(t.get(k, "") for k in ["addr:province", "addr:city", "addr:quarter", "addr:neighbourhood", "addr:block_number", "addr:housenumber"])
            picked.append({"osm": f"{e['type']}/{e['id']}", "name": name, "kind": kind, "lat": lat, "lon": lon,
                           "addr": addr, "edited": e.get("timestamp", "")[:10]})
    random.Random(7).shuffle(picked)
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(picked[0].keys()))
        w.writeheader()
        w.writerows(picked)
    print(len(picked))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
