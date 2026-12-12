"""Collects one point per station name from a Protomaps basemap extract.

The basemap has a point for each operator's station (JR, the subway and private lines each have
their own 新宿 or 五反田), so the same name is set two or three times on the town view. This reads
the z14 tiles, joins stations of the same name within 800 m into one point (their middle), and
keeps the smallest min_zoom so the biggest stations still come first.

Usage: tippecanoe-decode -z14 -Z14 -l pois EXTRACT.pmtiles | python3 -I extract_stations.py OUT.geojson
"""

import json
import math
import sys


def walk(node, out):
    """Finds every station point in tippecanoe-decode's nested output."""
    if isinstance(node, dict):
        if node.get("type") == "Feature":
            p = node.get("properties", {})
            if p.get("kind") == "station" and p.get("name") and node["geometry"]["type"] == "Point":
                x, y = node["geometry"]["coordinates"]
                out.append((p["name"], x, y, p.get("min_zoom", 15)))
            return
        for v in node.values():
            walk(v, out)
    elif isinstance(node, list):
        for v in node:
            walk(v, out)


def meters(a, b):
    """Rough distance between two (lng, lat) points."""
    dx = (a[0] - b[0]) * 111320 * math.cos(math.radians(a[1]))
    dy = (a[1] - b[1]) * 110950
    return math.hypot(dx, dy)


def main():
    found = []
    walk(json.load(sys.stdin), found)
    groups = []  # [name, [points], min_zoom]
    for name, x, y, mz in found:
        for g in groups:
            if g[0] == name and meters(g[1][0], (x, y)) < 800:
                g[1].append((x, y))
                g[2] = min(g[2], mz)
                break
        else:
            groups.append([name, [(x, y)], mz])
    features = []
    for name, pts, mz in groups:
        cx = sum(p[0] for p in pts) / len(pts)
        cy = sum(p[1] for p in pts) / len(pts)
        features.append({"type": "Feature", "properties": {"name": name, "min_zoom": mz, "points": len(pts)},
                         "geometry": {"type": "Point", "coordinates": [round(cx, 5), round(cy, 5)]}})
    json.dump({"type": "FeatureCollection", "features": features}, open(sys.argv[1], "w"), ensure_ascii=False)
    print(f"{len(found)} station points -> {len(features)} names", file=sys.stderr)


if __name__ == "__main__":
    main()
