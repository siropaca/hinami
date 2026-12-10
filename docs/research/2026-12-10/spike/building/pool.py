"""Pool the per-point CSVs into urban (4 points) and suburban (2 points) totals."""
import csv
import sys
from collections import defaultdict

work = sys.argv[1]
URBAN = {"ebisu", "dogenzaka", "shinjuku", "shinbashi"}
SUB = {"nishiogikubo", "tamaplaza"}


def rows(name):
    with open(f"{work}/out/{name}.csv", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


print("== Q1 pooled (share of shops)")
for grp, pts in (("urban", URBAN), ("suburb", SUB)):
    acc = defaultdict(lambda: defaultdict(float))
    for r in rows("q1_address"):
        if r["point"] in pts:
            for kk in ("shops", "address", "building_name", "floor_explicit", "floor_room", "floor_any", "name_or_floor", "block_key"):
                acc[r["src"]][kk] += num(r.get(kk))
    for src, a in acc.items():
        n = a["shops"]
        print(grp, src, int(n), *(f"{kk}={100 * a[kk] / n:.0f}%" for kk in ("address", "building_name", "floor_any", "floor_room", "name_or_floor", "block_key") if a[kk]))

print("== Q2 pooled (shops in groups of 5+ / keyed shops)")
for grp, pts in (("urban", URBAN), ("suburb", SUB)):
    acc = defaultdict(lambda: defaultdict(float))
    for r in rows("q2_groups"):
        if r["point"] in pts and r["label"] in ("address", "footprint"):
            a = acc[(r["src"], r["label"])]
            for kk in ("shops_total", "shops_keyed", "groups", "shops", "g_1", "g_2", "g_3-4", "g_5-9", "g_10+", "s_1", "s_2", "s_3-4", "s_5-9", "s_10+"):
                a[kk] += num(r[kk])
        if r["point"] in pts and r["label"] == "agree_pairs":
            acc[(r["src"], "agree")]["pairs"] += num(r["groups"])
            acc[(r["src"], "agree")]["same"] += num(r["shops"])
    for (src, lab), a in sorted(acc.items()):
        if lab == "agree":
            print(grp, src, "same-address pairs in same footprint", f"{100 * a['same'] / a['pairs']:.0f}%")
            continue
        s5 = a["s_5-9"] + a["s_10+"]
        g5 = a["g_5-9"] + a["g_10+"]
        print(grp, src, lab, f"keyed={100 * a['shops_keyed'] / a['shops_total']:.0f}%", f"groups={int(a['groups'])}",
              f"g5+={int(g5)} ({100 * g5 / a['groups']:.0f}% of groups)", f"shops_in_5+={100 * s5 / a['shops']:.0f}%",
              f"shops_alone={100 * a['s_1'] / a['shops']:.0f}%", f"g10+={int(a['g_10+'])}")

print("== Q3 pooled")
for grp, pts in (("urban", URBAN), ("suburb", SUB)):
    acc = defaultdict(lambda: defaultdict(float))
    for r in rows("q3_names"):
        if r["point"] in pts:
            for kk in ("n", "shops", "osm_name", "osm_name_shops", "addr_name", "addr_name_shops", "either", "either_shops", "levels_known"):
                acc[r["buildings"]][kk] += num(r[kk])
    for b, a in acc.items():
        print(grp, b, int(a["n"]), f"osm={100 * a['osm_name'] / a['n']:.0f}%", f"addr={100 * a['addr_name'] / a['n']:.0f}%",
              f"either={100 * a['either'] / a['n']:.0f}%", f"either_shopw={100 * a['either_shops'] / a['shops']:.0f}%",
              f"osm_shopw={100 * a['osm_name_shops'] / a['shops']:.0f}%", f"levels={100 * a['levels_known'] / a['n']:.0f}%")

print("== Q4 pooled (trial-weighted)")
for grp, pts in (("urban", URBAN), ("suburb", SUB)):
    acc = defaultdict(lambda: defaultdict(float))
    for r in rows("q4_inference"):
        if r["point"] in pts:
            t = num(r["trials"])
            a = acc[r["offset_m"]]
            a["t"] += t
            for kk in ("b1", "b3", "sb1", "sb3", "s1", "s3", "s5", "s10", "sL", "one_bld", "one_shop"):
                a[kk] += num(r[kk]) * t
    for off, a in acc.items():
        print(grp, off, *(f"{kk}={a[kk] / a['t']:.0f}%" for kk in ("b1", "b3", "sb1", "sb3", "s1", "s3", "s10", "sL", "one_bld", "one_shop")))

print("== Q5 pooled (5+)")
for grp, pts in (("urban", URBAN), ("suburb", SUB)):
    a = defaultdict(float)
    for r in rows("q5_board"):
        if r["point"] in pts and r["buildings"] == "5+":
            for kk in ("n", "floor_all", "floor_half", "floor_none"):
                a[kk] += num(r[kk])
    print(grp, int(a["n"]), f"all={100 * a['floor_all'] / a['n']:.0f}%", f"half+={100 * a['floor_half'] / a['n']:.0f}%", f"none={100 * a['floor_none'] / a['n']:.0f}%")
