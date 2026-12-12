"""Accuracy of three geocoders on Japanese-format chain-store addresses, raw and with whitespace removed.

Usage: python analyze2.py   (run in the geocode/ folder)
"""
import csv
import json
import math
import re
import statistics


def dist(a1, o1, a2, o2):
    """Approximate distance in meters."""
    x = math.radians(o2 - o1) * math.cos(math.radians((a1 + a2) / 2))
    return 6371000 * math.hypot(x, math.radians(a2 - a1))


def load(path):
    """JSON lines keyed by id."""
    return {d["id"]: d for d in map(json.loads, open(path, encoding="utf-8"))}


def pick_geolonia(d):
    """(lat, lon, level) from a Geolonia result."""
    p = d["point"]
    return p["lat"], p["lng"], "house" if p["level"] == 8 else "town" if p["level"] == 3 else "coarse"


def pick_gsi(d):
    """(lat, lon, level) from a GSI result."""
    c = d["res"][0]
    t = c["properties"]["title"]
    return c["geometry"]["coordinates"][1], c["geometry"]["coordinates"][0], "house" if "号" in t else "block" if "番" in t else "town"


def pick_jag(d):
    """(lat, lon, level) from a jageocoder result."""
    n = d["res"][0]["node"]
    lv = n["level"]
    return n["y"], n["x"], "house" if lv == 8 else "block" if lv == 7 else "town" if lv in (5, 6) else "coarse"


def report(name, ref, res, picker):
    """Print accuracy rows."""
    ds, lv = [], {}
    for i, r in ref.items():
        la, lo, level = picker(res[i])
        d = dist(float(r["lat"]), float(r["lon"]), la, lo)
        ds.append(d)
        lv.setdefault(level, []).append(d)
    n = len(ds)
    line = f"| {name} | {sum(d <= 30 for d in ds) / n:.0%} | {sum(d <= 100 for d in ds) / n:.0%} | {sum(d <= 300 for d in ds) / n:.0%} | {statistics.median(ds):.0f} m |"
    for k in ["house", "block", "town", "coarse"]:
        v = lv.get(k, [])
        line += f" {len(v)} ({statistics.median(v):.0f} m) |" if v else " 0 |"
    print(line)


def main():
    """Load results and print the comparison table."""
    ref_all = {r["id"]: r for r in csv.DictReader(open("sample.csv", encoding="utf-8"))}
    ref = {i: r for i, r in ref_all.items() if not re.search(r"[A-Za-z]{4,}", r["address"])}
    g, gc = load("out_geolonia.jsonl"), load("out_geolonia_clean.jsonl")
    s = load("out_gsi.jsonl")
    j = load("out_jageocoder.jsonl")
    jc = dict(j)
    jc.update(load("out_jageocoder_ws.jsonl"))
    print(f"n={len(ref)} (Japanese-format addresses)")
    print("| geocoder | <=30 m | <=100 m | <=300 m | median | house-level n (median) | block | town | coarse |")
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    report("Geolonia (raw)", ref, g, pick_geolonia)
    report("Geolonia (spaces removed)", ref, gc, pick_geolonia)
    report("GSI (raw)", ref, s, pick_gsi)
    report("jageocoder (raw)", ref, j, pick_jag)
    report("jageocoder (spaces removed)", ref, jc, pick_jag)
    # latency
    for name, d in [("Geolonia", g), ("GSI", s), ("jageocoder", j)]:
        ms = [x["ms"] for x in d.values()]
        print(name, "latency median", statistics.median(ms), "ms, p90", sorted(ms)[int(len(ms) * 0.9)], "ms")


if __name__ == "__main__":
    main()
