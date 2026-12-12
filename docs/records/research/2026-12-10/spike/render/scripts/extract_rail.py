"""Collects the railways of a Protomaps basemap extract into one small GeoJSON, sorted into JR,
Shinkansen and other companies.

The basemap has no railways below z11, and its z11 railways have no names, so neither the widest
view (land, sea and the Shinkansen) nor the town view (JR drawn as on paper maps) can be drawn
from it alone. This reads the z12 tiles (where lines carry their names), keeps the named
railways above ground, sorts them by name (the basemap has no operator), joins the pieces cut at
tile edges and simplifies them for z5 to z12.

Usage: tippecanoe-decode -z12 -Z12 -l roads EXTRACT.pmtiles | python3 -I extract_rail.py OUT.geojson
"""

import json
import math
import sys


# Names that belong to railway companies other than JR (same list as style/make-style.mjs).
PRIVATE = [
    "京王", "小田急", "東急", "西武", "東武", "京急", "京浜急行", "京成", "相鉄", "相模鉄道",
    "メトロ", "都営", "臨海", "りんかい", "ゆりかもめ", "多摩", "つくば", "首都圏新都市", "埼玉高速",
    "横浜市営", "みなとみらい", "江ノ", "湘南モノレール", "箱根", "伊豆", "富士急", "東葉", "北総", "新京成",
    "流鉄", "秩父", "舞浜", "千葉都市", "山万", "関東鉄道", "上信", "上毛", "銚子", "いすみ",
    "小湊", "真岡", "わたらせ", "野岩", "会津", "シーサイド", "モノレール", "舎人", "芝山",
    "東京都交通局", "横浜高速", "伊勢原", "大山", "高尾登山", "御岳登山", "ケーブル",
    "鉄道", "電鉄", "鐵道", "伊勢崎", "桐生線", "まきば", "リニア", "Parked",
    "Keio", "Keikyu", "Keihin", "Tokyu", "Odakyu", "Seibu", "Tobu", "Keisei", "Sotetsu",
]
KINDS = {"rail", "narrow_gauge", "light_rail", "monorail", "preserved"}


def sort_of(name, detail):
    """JR, Shinkansen or another company, by the line's name."""
    if "新幹線" in name:
        return "shinkansen"
    if detail != "rail" or any(p in name for p in PRIVATE):
        return "private"
    return "jr"


def walk(node, out):
    """Finds every named railway above ground in tippecanoe-decode's nested output."""
    if isinstance(node, dict):
        if node.get("type") == "Feature":
            p = node.get("properties", {})
            name = p.get("name") or ""
            detail = p.get("kind_detail")
            if (p.get("kind") == "rail" and name and detail in KINDS and not p.get("service")
                    and not p.get("is_tunnel")):
                g = node["geometry"]
                parts = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
                for part in parts:
                    out.append(((name, sort_of(name, detail)), [tuple(c) for c in part]))
            return
        for v in node.values():
            walk(v, out)
    elif isinstance(node, list):
        for v in node:
            walk(v, out)


def key(pt):
    """Rounds a point so pieces cut at a tile edge meet."""
    return (round(pt[0], 5), round(pt[1], 5))


def join(lines):
    """Joins pieces that share an end into longer lines."""
    lines = [list(l) for l in lines if len(l) > 1]
    changed = True
    while changed:
        changed = False
        ends = {}
        for i, l in enumerate(lines):
            ends.setdefault(key(l[0]), []).append((i, 0))
            ends.setdefault(key(l[-1]), []).append((i, -1))
        used = set()
        merged = []
        for i, l in enumerate(lines):
            if i in used:
                continue
            used.add(i)
            cur = l
            grown = True
            while grown:
                grown = False
                for end in (-1, 0):
                    for j, side in ends.get(key(cur[end]), []):
                        if j in used:
                            continue
                        other = lines[j] if (side == 0) == (end == -1) else list(reversed(lines[j]))
                        cur = cur + other[1:] if end == -1 else other[:-1] + cur
                        used.add(j)
                        grown = changed = True
                        break
            merged.append(cur)
        lines = merged
    return lines


def simplify(pts, tol):
    """Douglas-Peucker in degrees (fine for drawing at z5 to z11)."""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy) or 1e-12
    far, idx = 0.0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / norm
        if d > far:
            far, idx = d, i
    if far <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[: idx + 1], tol)[:-1] + simplify(pts[idx:], tol)


def main():
    found = []
    walk(json.load(sys.stdin), found)
    by_name = {}
    for k, pts in found:
        by_name.setdefault(k, []).append(pts)
    features = []
    for (name, sort), parts in sorted(by_name.items()):
        for line in join(parts):
            line = simplify(line, 0.0001)
            if len(line) > 1:
                features.append({
                    "type": "Feature",
                    "properties": {"name": name, "sort": sort},
                    "geometry": {"type": "LineString", "coordinates": [[round(x, 5), round(y, 5)] for x, y in line]},
                })
    json.dump({"type": "FeatureCollection", "features": features}, open(sys.argv[1], "w"), ensure_ascii=False)
    sorts = {}
    for (name, sort) in by_name:
        sorts.setdefault(sort, []).append(name)
    print(f"{len(found)} pieces -> {len(features)} lines", file=sys.stderr)
    for sort, names in sorted(sorts.items()):
        print(f"  {sort} ({len(names)}): {' '.join(sorted(names))}", file=sys.stderr)


if __name__ == "__main__":
    main()
