"""Dump parsed addresses of study shops for eyeballing the parser (work file, has shop names)."""
import sys, os, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import building_measure as BM, duckdb
work = sys.argv[1]
points = BM.load_points(f"{work}/points.csv")
con = duckdb.connect()
permits = BM.load_permits(points)
rows = []
for p in points:
    data = {"overture": BM.load_overture_food(con, p), "fsq": BM.load_fsq_food(con, p), "permit": permits[p["point"]]}
    for src, shops in data.items():
        for s in shops:
            BM.parse_shop(s)
        BM.address_keys(shops)
        for s in shops:
            if s["dist"] > BM.R_STUDY:
                continue
            rows.append((p["point"], src, s["address"], s.get("katagaki", ""), s["town"], "-".join(map(str, s["nums"])), s["building"], s["floor"], s["floor_how"], s["form"], s.get("town_c",""), s.get("akey")))
with open(f"{work}/out/parsed_all.tsv", "w", encoding="utf-8") as f:
    for r in rows:
        f.write("\t".join("" if x is None else str(x) for x in r) + "\n")
print(len(rows))
