"""Compare geocoder results with the chains' own store coordinates.

Usage: python analyze.py <sample.csv> <out_geolonia.jsonl> <out_gsi.jsonl> <out_jageocoder.jsonl>
Prints, per geocoder: share of results within 30/100/300 m, median error, by precision level, and latency.
"""
import csv
import json
import math
import statistics
import sys


def dist(lat1, lon1, lat2, lon2):
    """Approximate distance in meters."""
    x = math.radians(lon2 - lon1) * math.cos(math.radians((lat1 + lat2) / 2))
    y = math.radians(lat2 - lat1)
    return 6371000 * math.hypot(x, y)


def load(path):
    """Load JSON lines keyed by id."""
    return {d["id"]: d for d in (json.loads(l) for l in open(path, encoding="utf-8"))}


def summarize(name, rows):
    """Print accuracy and latency figures for one geocoder."""
    ds = [r["d"] for r in rows if r["d"] is not None]
    n = len(rows)
    print(f"\n== {name}  n={n}  answered={len(ds)}")
    for t in (30, 100, 300):
        print(f"  <= {t:>3} m: {sum(d <= t for d in ds)} ({100 * sum(d <= t for d in ds) / n:.0f}%)")
    if ds:
        print(f"  median error: {statistics.median(ds):.0f} m")
    by = {}
    for r in rows:
        by.setdefault(r["lvl"], []).append(r["d"])
    for k in sorted(by, key=str):
        v = [d for d in by[k] if d is not None]
        med = f"{statistics.median(v):.0f}" if v else "-"
        print(f"  level {k}: {len(by[k])} rows, median {med} m, <=30m {sum(d <= 30 for d in v)}")
    ms = [r["ms"] for r in rows if r.get("ms") is not None]
    if ms:
        print(f"  latency median {statistics.median(ms):.0f} ms, max {max(ms)} ms")


def main(sample, geo, gsi, jag):
    """Join results with the reference coordinates and summarize."""
    ref = {r["id"]: r for r in csv.DictReader(open(sample, encoding="utf-8"))}
    g, s, j = load(geo), load(gsi), load(jag)
    out = {"geolonia": [], "gsi": [], "jageocoder": []}
    for i, r in ref.items():
        la, lo = float(r["lat"]), float(r["lon"])
        x = g.get(i, {})
        p = x.get("point")
        out["geolonia"].append({"d": dist(la, lo, p["lat"], p["lng"]) if p else None, "lvl": p["level"] if p else None, "ms": x.get("ms")})
        x = s.get(i, {})
        res = x.get("res") or []
        if res:
            c = res[0]["geometry"]["coordinates"]
            title = res[0]["properties"]["title"]
            lvl = "号" if "号" in title else "番" if "番" in title else "町"
            out["gsi"].append({"d": dist(la, lo, c[1], c[0]), "lvl": lvl, "ms": x.get("ms")})
        else:
            out["gsi"].append({"d": None, "lvl": None, "ms": x.get("ms")})
        x = j.get(i, {})
        res = x.get("res") or []
        if res:
            nd = res[0]["node"]
            out["jageocoder"].append({"d": dist(la, lo, nd["y"], nd["x"]), "lvl": nd["level"], "ms": x.get("ms")})
        else:
            out["jageocoder"].append({"d": None, "lvl": None, "ms": x.get("ms")})
    for k, v in out.items():
        summarize(k, v)
    # Rows where the best geocoder still lands far away: reference may be off, or address is in a mall etc.
    print("\nrows where all three are > 100 m from the reference:")
    for idx, (i, r) in enumerate(ref.items()):
        ds = [out[k][idx]["d"] for k in out]
        if all(d is None or d > 100 for d in ds):
            print("  ", r["brand"], r["address"], [None if d is None else round(d) for d in ds])


if __name__ == "__main__":
    main(*sys.argv[1:5])
