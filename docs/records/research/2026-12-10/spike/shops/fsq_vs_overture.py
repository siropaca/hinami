"""Compare FSQ OS Places (Japan extract) with Overture around the 5 survey points of map-places.md.

Usage: python -I fsq_vs_overture.py <spike_places_dir> <fsq_jp.parquet> <overture_jp.parquet>
Prints counts within 500 m and the share of each source's food POIs that the other source has
(name match within 80 m, using the same matcher as analyze.py).
"""
import math
import sys

spike, fsq_path, ov_path = sys.argv[1:4]
sys.path.insert(0, spike)
import duckdb  # noqa: E402

import analyze as A  # noqa: E402

points = A.load_points(f"{spike}/points.csv")
ov = A.load_overture(ov_path, points)
con = duckdb.connect()
L1 = "list_transform(fsq_category_labels, lambda x: split_part(x,' > ',1))"
LL = "list_transform(fsq_category_labels, lambda x: split_part(x,' > ',-1))"
CONTAINER_LEAF = {
    "Shopping Mall", "Department Store", "Hotel", "Train Station", "Metro Station", "Bus Station",
    "Parking", "Office Building", "Building", "Supermarket", "Food Court", "Airport", "Event Space",
}
fsq = {}
for p in points:
    dlat = A.FETCH_RADIUS / 110_540.0
    dlon = A.FETCH_RADIUS / (111_320.0 * math.cos(math.radians(p["lat"])))
    rows = con.execute(
        f"""SELECT fsq_place_id, name, latitude, longitude, date_closed, date_refreshed,
                   list_has_any({L1}, ['Dining and Drinking']) AS food, {LL} AS leaves
            FROM read_parquet('{fsq_path}')
            WHERE country='JP' AND latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?""",
        [p["lat"] - dlat, p["lat"] + dlat, p["lon"] - dlon, p["lon"] + dlon],
    ).fetchall()
    items = []
    for fid, name, lat, lon, closed, refreshed, food, leaves in rows:
        d = A.haversine(p["lat"], p["lon"], lat, lon)
        if d > A.FETCH_RADIUS:
            continue
        items.append({
            "id": fid, "name": name or "", "names": A.name_variants([name] if name else []),
            "group": "food" if food else "other", "lat": lat, "lon": lon, "dist": d,
            "closed": closed is not None, "refreshed": refreshed or "",
            "matchable": not (set(leaves or []) & CONTAINER_LEAF),
        })
    fsq[p["point"]] = items

print("point,fsq_food_open,fsq_food_closed,fsq_open_refreshed_2024+,ov_food,"
      "fsq_open_food_in_ov,ov_food_in_fsq_open,fsq_only_open,union_food")
tot = [0] * 8
for p in points:
    k = p["point"]
    f_open = [x for x in fsq[k] if x["group"] == "food" and not x["closed"] and x["dist"] <= A.RADIUS]
    f_closed = [x for x in fsq[k] if x["group"] == "food" and x["closed"] and x["dist"] <= A.RADIUS]
    fresh = [x for x in f_open if x["refreshed"][:4] >= "2024"]
    o_food = [x for x in ov[k] if x["group"] == "food" and x["dist"] <= A.RADIUS]
    ov_all = ov[k]
    fsq_open_all = [x for x in fsq[k] if not x["closed"]]
    f_in_o = sum(1 for x in f_open if A.find_match(x, ov_all, A.MATCH_DIST)[0] is not None)
    o_in_f = sum(1 for x in o_food if A.find_match(x, fsq_open_all, A.MATCH_DIST)[0] is not None)
    fsq_only = len(f_open) - f_in_o
    union = len(o_food) + fsq_only
    row = [len(f_open), len(f_closed), len(fresh), len(o_food), f_in_o, o_in_f, fsq_only, union]
    tot = [a + b for a, b in zip(tot, row)]
    print(k + "," + ",".join(map(str, row)))
print("total," + ",".join(map(str, tot)))
