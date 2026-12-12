"""Use address geocodes (jageocoder, 号 level) to put shops into buildings, and re-run the guessing test.

Usage: python -I geo_check.py <work_dir>
Reads raw/geo_jageocoder.jsonl (geocode_keys.py). For ebisu, dogenzaka, shinjuku:
  1. how many address blocks geocode to the 号 (level 8) and fall inside a footprint
  2. raw shop position vs address position: same footprint? which one carries the right building name?
  3. shops per building when shops are placed by address
  4. guessing from a photo taken in the address's building (offset 15/30/50 m):
     nearest 1/3 footprints vs nearest k shops by their data coordinates
"""
import collections
import json
import math
import os
import statistics
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb  # noqa: E402

import building_measure as BM  # noqa: E402
import building_extra as BX  # noqa: E402
import geocode_keys as GK  # noqa: E402


SNAP_M = 6.0  # address points sit on the building edge or just in front of it (95% within 6 m)


def smallest_inside(x: float, y: float, grid: BM.Grid):
    """Smallest footprint containing (x, y), else the nearest footprint within SNAP_M, else None."""
    cands = grid.near(x, y, SNAP_M + 1)
    inside = [b for b in cands if b.contains(x, y)]
    if inside:
        return min(inside, key=lambda b: b.area)
    best, bd = None, SNAP_M
    for b in cands:
        if b.bbox_dist(x, y) <= bd:
            d = b.dist(x, y)
            if d <= bd:
                best, bd = b, d
    return best


def main(work: str) -> None:
    """Run the checks."""
    geo = {}
    with open(f"{work}/raw/geo_jageocoder.jsonl", encoding="utf-8") as f:
        for line in f:
            r = json.loads(line)
            if r["res"]:
                n = r["res"][0]["node"]
                geo[r["address"]] = (n["y"], n["x"], n["level"])
    points = [p for p in BM.load_points(f"{work}/points.csv") if p["point"] in GK.WARD]
    con = duckdb.connect()
    permits = BM.load_permits(points)
    buildings = BM.load_buildings(f"{work}/raw/overture_buildings.parquet", points)
    print("== 1-3 geocode, footprint agreement, name proxy, shops per building by address")
    print("point,keys,level8,level7,lower,level8_in_footprint,shops_l8,raw_eq_geo,name_raw_ok,name_geo_ok,name_cases,"
          "fp_5plus_raw,shops_5plus_raw,fp_5plus_geo,shops_5plus_geo")
    q4 = []
    for p in points:
        k = p["point"]
        fr = BM.Frame(p["lat"], p["lon"])
        grid = BM.Grid(40.0)
        for b in buildings[k]:
            grid.add(b, b.bbox)
        ov = BM.load_overture_food(con, p)
        for s in ov:
            BM.parse_shop(s)
            BM.assign_building(s, fr, grid)
        BM.address_keys(ov)
        levels = collections.Counter()
        keys_seen = set()
        for s in ov:
            s["geo_bld"] = None
            if s["dist"] > BM.R_STUDY or not s["akey"]:
                continue
            a = GK.address_text(k, s["akey"][0], list(s["akey"][1])) if any(
                "一" <= c <= "鿿" or "぀" <= c <= "ヿ" for c in s["akey"][0]) else None
            if not a or a not in geo:
                continue
            lat, lon, lv = geo[a]
            if a not in keys_seen:
                keys_seen.add(a)
                levels[8 if lv >= 8 else 7 if lv == 7 else 0] += 1
            if lv < 8:
                continue
            gx, gy = fr.xy(lat, lon)
            s["gx"], s["gy"] = gx, gy
            s["geo_bld"] = smallest_inside(gx, gy, grid)
            s["geo_addr"] = a
        l8 = [s for s in ov if s["dist"] <= BM.R_STUDY and s.get("gx") is not None]
        in_fp = [s for s in l8 if s["geo_bld"] is not None]
        keys_in_fp = {s["geo_addr"] for s in in_fp}
        same = sum(1 for s in in_fp if s["bld"] is s["geo_bld"])
        # name proxy: the shop's own address names a building; does the footprint's OSM name agree?
        raw_ok = geo_ok = cases = 0
        for s in in_fp:
            if not s["building"] or s["bld"] is None or not s["bld"].name or not s["geo_bld"].name:
                continue
            cases += 1
            raw_ok += BX.name_sim(s["building"], s["bld"].name) >= 0.5
            geo_ok += BX.name_sim(s["building"], s["geo_bld"].name) >= 0.5
        study = [s for s in ov if s["dist"] <= BM.R_STUDY]
        # majority footprint of a same-address group (by shop coordinates) vs the address point's footprint
        by_addr = collections.defaultdict(list)
        for s in in_fp:
            by_addr[s["geo_addr"]].append(s)
        maj_n = maj_same = maj_named = 0
        for a_, grp in by_addr.items():
            ids = collections.Counter(s["bld"].id for s in grp if s["bld"] is not None)
            if len(grp) < 3 or not ids:
                continue
            maj_n += 1
            maj_same += ids.most_common(1)[0][0] == grp[0]["geo_bld"].id
        print(f"#majority {k}: groups(3+)={maj_n} majority_footprint==address_footprint={BM.pct(maj_same, maj_n)}")
        raw_g = collections.Counter(s["bld"].id for s in study if s["bld"] is not None)
        geo_g = collections.Counter(s["geo_bld"].id for s in study if s["geo_bld"] is not None)
        print(",".join(str(x) for x in [
            k, len(keys_seen), levels[8], levels[7], levels[0], len(keys_in_fp), len(l8), BM.pct(same, len(in_fp)),
            BM.pct(raw_ok, cases), BM.pct(geo_ok, cases), cases,
            sum(1 for v in raw_g.values() if v >= 5), sum(v for v in raw_g.values() if v >= 5),
            sum(1 for v in geo_g.values() if v >= 5), sum(v for v in geo_g.values() if v >= 5),
        ]))

        # 4. guessing: photo in the address's building, shops listed by their data coordinates
        sgrid = BM.Grid(30.0)
        for s in ov:
            sgrid.add(s, (s["x"], s["y"], s["x"], s["y"]))
        board_by_geo = collections.Counter(s["geo_bld"].id for s in ov if s.get("geo_bld") is not None)
        with_shops = {s["bld"].id for s in ov if s["bld"] is not None} | set(board_by_geo)
        sbgrid = BM.Grid(40.0)
        for b in buildings[k]:
            if b.id in with_shops:
                sbgrid.add(b, b.bbox)
        if not in_fp:
            continue
        for off in BM.OFFSETS:  # 0 m: the photo at the address point itself
            acc = collections.defaultdict(float)
            b1len, b3len, b3s = [], [], []
            cnt = 0
            for s in in_fp:
                rot = (zlib.crc32(s["id"].encode()) % 3600) / 3600 * 2 * math.pi
                for i in range(BM.N_DIRECTIONS):
                    ang = rot + i * 2 * math.pi / BM.N_DIRECTIONS
                    x, y = s["gx"] + off * math.cos(ang), s["gy"] + off * math.sin(ang)
                    ids = [t[2].id for t in BM.top_buildings(x, y, grid, 3)]
                    acc["b1"] += ids[:1] == [s["geo_bld"].id]
                    acc["b3"] += s["geo_bld"].id in ids
                    ids_s = [t[2].id for t in BM.top_buildings(x, y, sbgrid, 3)]
                    acc["sb1"] += ids_s[:1] == [s["geo_bld"].id]
                    acc["sb3"] += s["geo_bld"].id in ids_s
                    b3s.append(sum(board_by_geo[i2] for i2 in ids_s))
                    acc["sL"] += BM.shop_hit(x, y, s, sgrid, b3s[-1])
                    for kk in (3, 10):
                        acc[f"s{kk}"] += BM.shop_hit(x, y, s, sgrid, kk)
                    b1len.append(board_by_geo[ids[0]] if ids else 0)
                    b3len.append(sum(board_by_geo[i2] for i2 in ids))
                    cnt += 1
            q4.append([k, off, cnt, len(in_fp)] + [f"{100 * acc[x] / cnt:.0f}%" for x in ("b1", "b3", "sb1", "sb3", "s3", "s10", "sL")]
                      + [statistics.median(b1len), statistics.median(b3len), statistics.median(b3s)])
    print("== 4 guessing (truth = building of the geocoded address)")
    print("point,offset_m,trials,shops,building_top1,building_top3,shopbld_top1,shopbld_top3,shops_near3,shops_near10,shops_nearL,"
          "board1_median,board3_median,board3_shopbld_median")
    for r in q4:
        print(",".join(str(x) for x in r))


if __name__ == "__main__":
    main(sys.argv[1])
