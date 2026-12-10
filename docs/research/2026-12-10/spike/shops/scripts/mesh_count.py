"""Estimate the number of restaurants (Economic Census 2021, 500 m mesh, M76 and M77) within 500 m of points.

Each mesh count is weighted by the share of the mesh area inside the circle (sampled on a grid).
Usage: mesh_count.py <dir with <first-mesh>.csv files> lat,lon,label ...
"""
import csv
import glob
import math
import os
import sys


def mesh_box(code: str) -> tuple[float, float, float, float]:
    """Return (south, west, north, east) of a 9-digit half mesh code."""
    a, b = int(code[0:2]), int(code[2:4])
    c, d = int(code[4]), int(code[5])
    e, f = int(code[6]), int(code[7])
    h = int(code[8])
    lat = a / 1.5 + c * (5 / 60) + e * (30 / 3600)
    lon = b + 100 + d * (7.5 / 60) + f * (45 / 3600)
    if h in (3, 4):
        lat += 15 / 3600
    if h in (2, 4):
        lon += 22.5 / 3600
    return lat, lon, lat + 15 / 3600, lon + 22.5 / 3600


def hav(lat1, lon1, lat2, lon2):
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def main() -> None:
    data = {}
    for path in glob.glob(os.path.join(sys.argv[1], "*.csv")):
        with open(path, encoding="utf-8") as f:
            r = csv.reader(f)
            codes = next(r)
            names = next(r)
            i76 = names.index("　Ｍ76飲食店")
            i77 = names.index("　Ｍ77持ち帰り・配達飲食サービス業")
            for row in r:
                def val(i):
                    v = row[i]
                    return int(v) if v.isdigit() else None
                data[row[0]] = (val(i76), val(i77), row[i76], row[i77])
    for arg in sys.argv[2:]:
        lat, lon, label = arg.split(",")
        lat, lon = float(lat), float(lon)
        t76 = t77 = 0.0
        hidden = 0
        n = 20
        for code, (c76, c77, raw76, raw77) in data.items():
            s, w, nn, e = mesh_box(code)
            if hav(lat, lon, (s + nn) / 2, (w + e) / 2) > 1000:
                continue
            inside = sum(1 for i in range(n) for j in range(n)
                         if hav(lat, lon, s + (i + .5) * (nn - s) / n, w + (j + .5) * (e - w) / n) <= 500) / (n * n)
            if inside == 0:
                continue
            if c76 is None or c77 is None:
                hidden += 1
            t76 += (c76 or 0) * inside
            t77 += (c77 or 0) * inside
        print(f"{label}\tM76={t76:.0f}\tM77={t77:.0f}\ttotal={t76 + t77:.0f}\thidden_meshes={hidden}")


if __name__ == "__main__":
    main()
