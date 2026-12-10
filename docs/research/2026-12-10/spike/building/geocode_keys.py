"""List the address blocks (town + 丁目-番-号) of study shops and geocode them with the jageocoder demo.

Usage:
  python -I geocode_keys.py <work_dir> list <points...>       -> out/geo_keys.csv
  python -I geocode_keys.py <work_dir> run                     -> raw/geo_jageocoder.jsonl (1 request per second)
The demo may be used for performance evaluation (its terms); requests are paced at 1 per second.
"""
import csv
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

WARD = {"ebisu": "東京都渋谷区", "dogenzaka": "東京都渋谷区", "shinjuku": "東京都新宿区"}
CHOME_LESS = {"宇田川町", "円山町", "神泉町", "桜丘町", "鶯谷町", "南平台町", "鉢山町", "猿楽町", "代官山町"}


def address_text(point: str, town: str, nums: list[int]) -> str:
    """Build a 住居表示 address string."""
    if town in CHOME_LESS or len(nums) == 2:
        return f"{WARD[point]}{town}{nums[0]}番{nums[1]}号"
    return f"{WARD[point]}{town}{nums[0]}丁目{nums[1]}番{nums[2]}号"


def do_list(work: str, points_sel: list[str]) -> None:
    """Collect unique keys from the three shop sources."""
    import duckdb
    import building_measure as BM
    points = [p for p in BM.load_points(f"{work}/points.csv") if p["point"] in points_sel]
    con = duckdb.connect()
    permits = BM.load_permits(points)
    keys = {}
    for p in points:
        data = {"overture": BM.load_overture_food(con, p), "fsq": BM.load_fsq_food(con, p), "permit": permits[p["point"]]}
        for shops in data.values():
            for s in shops:
                BM.parse_shop(s)
            BM.address_keys(shops)
            for s in shops:
                if s["dist"] <= BM.R_STUDY and s["akey"] and re.search(r"[一-龥ぁ-んァ-ヶ]", s["akey"][0]):
                    t, n = s["akey"]
                    keys[(p["point"], t, n)] = address_text(p["point"], t, list(n))
    with open(f"{work}/out/geo_keys.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["point", "town", "nums", "address"])
        for (pt, t, n), a in sorted(keys.items()):
            w.writerow([pt, t, "-".join(map(str, n)), a])
    print(len(keys))


def do_run(work: str) -> None:
    """Geocode each key once (resumable)."""
    out = f"{work}/raw/geo_jageocoder.jsonl"
    done = set()
    if os.path.exists(out):
        with open(out, encoding="utf-8") as f:
            done = {json.loads(line)["address"] for line in f}
    rows = list(csv.DictReader(open(f"{work}/out/geo_keys.csv", encoding="utf-8")))
    with open(out, "a", encoding="utf-8") as f:
        for r in rows:
            if r["address"] in done:
                continue
            t0 = time.time()
            body = subprocess.run(
                ["curl", "-s", "-m", "30", "-A", "hinami-research (address geocoding accuracy test)",
                 "https://jageocoder.info-proto.com/geocode?addr=" + urllib.parse.quote(r["address"])],
                capture_output=True, stdin=subprocess.DEVNULL).stdout
            try:
                res = json.loads(body)[:1]
            except ValueError:
                res = []
            f.write(json.dumps({"address": r["address"], "res": res}, ensure_ascii=False) + "\n")
            f.flush()
            time.sleep(max(0.0, 1.0 - (time.time() - t0)))
    print("done")


if __name__ == "__main__":
    if sys.argv[2] == "list":
        do_list(sys.argv[1], sys.argv[3:])
    else:
        do_run(sys.argv[1])
