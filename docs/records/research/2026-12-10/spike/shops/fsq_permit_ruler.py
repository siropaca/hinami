"""Measure FSQ OS Places (Japan extract) against the food-permit rulers built in permit_ruler_lib.

Usage: SPIKE_DIR=<spike/places> python -I fsq_permit_ruler.py <lib_dir> <jp_work_dir> <fsq.parquet> <overture.parquet>
Name-only matching (the FSQ extract carries no phone column), same matcher and radii as the ruler.
"""
import math
import os
import sys
from collections import Counter

lib_dir, work, fsq_path, ov_path = sys.argv[1:5]
sys.path.insert(0, lib_dir)
import duckdb  # noqa: E402

import permit_ruler_lib as R  # noqa: E402

R.work = work
A = R.A
L1 = "list_transform(fsq_category_labels, lambda x: split_part(x,' > ',1))"
LL = "list_transform(fsq_category_labels, lambda x: split_part(x,' > ',-1))"
CONTAINER_LEAF = {"Shopping Mall", "Department Store", "Hotel", "Train Station", "Metro Station", "Bus Station",
                  "Parking", "Office Building", "Building", "Supermarket", "Food Court", "Airport", "Event Space"}


def load_fsq_area(lat: float, lon: float, radius: float, open_only: bool) -> list[dict]:
    con = duckdb.connect()
    dlat = radius / 110_540.0
    dlon = radius / (111_320.0 * math.cos(math.radians(lat)))
    rows = con.execute(
        f"""SELECT name, latitude, longitude, date_closed, {LL} FROM read_parquet('{fsq_path}')
            WHERE country='JP' AND latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?""",
        [lat - dlat, lat + dlat, lon - dlon, lon + dlon]).fetchall()
    out = []
    for name, plat, plon, closed, leaves in rows:
        if open_only and closed is not None:
            continue
        if A.haversine(lat, lon, plat, plon) > radius:
            continue
        out.append({"name": name or "", "names": A.name_variants([name] if name else []), "lat": plat,
                    "lon": plon, "phones": set(), "matchable": not (set(leaves or []) & CONTAINER_LEAF)})
    return out


def name_only(p: dict) -> dict:
    q = dict(p)
    q["phone"] = ""
    return q


def rates(permits: list[dict], sources: dict[str, list[dict]], max_dist: float | None) -> Counter:
    c = Counter()
    for s in permits:
        s = name_only(s)
        hit = {k: R.match(s, items, max_dist)[0] is not None for k, items in sources.items()}
        c["n"] += 1
        for k, v in hit.items():
            c[k] += v
        c["ov_or_fsq_open"] += hit["overture"] or hit["fsq_open"]
        old = s["first"] and s["first"] <= "2023"
        c["n_old" if old else "n_new"] += 1
        c["fsq_open_old" if old else "fsq_open_new"] += hit["fsq_open"]
        c["ov_old" if old else "ov_new"] += hit["overture"]
    return c


def show(label: str, c: Counter) -> None:
    pct = R.pct
    print(f"{label}\tn={c['n']}\toverture={pct(c['overture'], c['n'])}\tfsq_open={pct(c['fsq_open'], c['n'])}"
          f"\tfsq_all={pct(c['fsq_all'], c['n'])}\tov_or_fsq_open={pct(c['ov_or_fsq_open'], c['n'])}"
          f"\t| <=2023 n={c['n_old']} ov={pct(c['ov_old'], c['n_old'])} fsq={pct(c['fsq_open_old'], c['n_old'])}"
          f"\t| 2024+ n={c['n_new']} ov={pct(c['ov_new'], c['n_new'])} fsq={pct(c['fsq_open_new'], c['n_new'])}")


points = A.load_points(os.path.join(os.environ["SPIKE_DIR"], "points.csv"))
files = {"ebisu": "13113", "nishiogikubo": "13115", "kanazawa": "17201", "tamaplaza": "14100", "obuse": "20000"}
tot = Counter()
for p in points:
    shops = [s for s in R.ifas_shops(R.read_ifas(os.path.join(work, "ifas", files[p["point"]] + ".csv")))
             if A.haversine(p["lat"], p["lon"], s["lat"], s["lon"]) <= 500]
    src = {"overture": R.load_overture_area(ov_path, p["lat"], p["lon"], 650),
           "fsq_open": load_fsq_area(p["lat"], p["lon"], 650, True),
           "fsq_all": load_fsq_area(p["lat"], p["lon"], 650, False)}
    c = rates(shops, src, 100)
    tot.update(c)
    show("A:" + p["point"], c)
show("A:total", tot)
for name, permits, center, radius in [
    ("B:obuse_town", R.nagano_obuse(), (36.6992135, 138.3130351), 4000),
    ("B:kichijoji", R.tokyo_kichijoji(), (35.70305, 139.57990), 1500),
]:
    src = {"overture": R.load_overture_area(ov_path, center[0], center[1], radius),
           "fsq_open": load_fsq_area(center[0], center[1], radius, True),
           "fsq_all": load_fsq_area(center[0], center[1], radius, False)}
    show(name, rates(permits, src, None))
