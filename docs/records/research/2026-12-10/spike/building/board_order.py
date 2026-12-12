"""What a building board can be ordered by when floors are missing.

Usage: python -I board_order.py <work_dir>
For footprints holding 5+ Overture food shops (300 m): share of names with kanji (need a reading to
sort by 五十音), Latin-only names, specific vs broad categories, shops FSQ also has, board length.
"""
import collections
import os
import re
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb  # noqa: E402

import building_measure as BM  # noqa: E402
import matcher as M  # noqa: E402

KANJI = re.compile(r"[㐀-鿿豈-﫿]")
KANA = re.compile(r"[぀-ヿ]")
LATIN = re.compile(r"[A-Za-z]")
BROAD = set(M.OVERTURE_BROAD_RESTAURANT) | {"bar", "cafe", "coffee_shop", "pub", "eat_and_drink"}


def main(work: str) -> None:
    """Print the board-order table."""
    points = BM.load_points(f"{work}/points.csv")
    con = duckdb.connect()
    buildings = BM.load_buildings(f"{work}/raw/overture_buildings.parquet", points)
    print("point,boards,shops,kanji_name,kana_only,latin_only,specific_cat,also_in_fsq,board_len_median,board_len_p90,"
          "board_len_max,levels_known")
    tot = collections.Counter()
    for p in points:
        k = p["point"]
        fr = BM.Frame(p["lat"], p["lon"])
        grid = BM.Grid(40.0)
        for b in buildings[k]:
            grid.add(b, b.bbox)
        ov = BM.load_overture_food(con, p)
        fsq = BM.load_fsq_food(con, p)
        for s in ov:
            BM.assign_building(s, fr, grid)
        st = [s for s in ov if s["dist"] <= BM.R_STUDY and s["bld"] is not None]
        g = collections.defaultdict(list)
        for s in st:
            g[s["bld"].id].append(s)
        boards = {bid: v for bid, v in g.items() if len(v) >= 5}
        shops = [s for v in boards.values() for s in v]
        n = len(shops)
        if not n:
            continue
        c = collections.Counter()
        for s in shops:
            name = s["name"]
            c["kanji"] += bool(KANJI.search(name))
            c["kana_only"] += bool(KANA.search(name)) and not KANJI.search(name)
            c["latin_only"] += bool(LATIN.search(name)) and not KANA.search(name) and not KANJI.search(name)
            c["specific"] += s["cat"] not in BROAD
            c["fsq"] += M.find_match(s, fsq, BM.MATCH_DIST)[0] is not None
        lens = sorted(len(v) for v in boards.values())
        bobj = {b.id: b for b in buildings[k]}
        lv = sum(1 for bid in boards if bobj[bid].levels)
        print(",".join(str(x) for x in [
            k, len(boards), n, BM.pct(c["kanji"], n), BM.pct(c["kana_only"], n), BM.pct(c["latin_only"], n),
            BM.pct(c["specific"], n), BM.pct(c["fsq"], n), statistics.median(lens), lens[int(len(lens) * 0.9)],
            lens[-1], BM.pct(lv, len(boards)),
        ]))
        tot.update({**c, "n": n})
    n = tot["n"]
    print("all", BM.pct(tot["kanji"], n), BM.pct(tot["kana_only"], n), BM.pct(tot["latin_only"], n),
          BM.pct(tot["specific"], n), BM.pct(tot["fsq"], n))


if __name__ == "__main__":
    main(sys.argv[1])
