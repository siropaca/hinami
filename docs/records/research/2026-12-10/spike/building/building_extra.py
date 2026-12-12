"""Checks on the building measures: name agreement, position quality, duplicates, floor spread.

Usage: python -I building_extra.py <work_dir>
Writes out/extra_*.csv and out/name_samples.tsv (shop and building names, for eyeballing).
"""
import collections
import csv
import os
import random
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb  # noqa: E402

import addr  # noqa: E402
import building_measure as BM  # noqa: E402
import matcher as M  # noqa: E402


def name_sim(a: str, b: str) -> float:
    """Similarity of two building names (shop-name matcher, with 'ビル' and 'Bldg' noise removed)."""
    def clean(x: str) -> str:
        x = addr.normalize(x).lower()
        for w in ("ビルディング", "ビル", "bldg", "building", "館", " "):
            x = x.replace(w, "")
        return x
    return M.best_similarity(M.name_variants([clean(a)]), M.name_variants([clean(b)]))


def dedup(shops: list[dict]) -> int:
    """Count distinct shops in a group (names that match each other count once)."""
    reps: list[dict] = []
    for s in shops:
        if not any(M.best_similarity(s["names"], r["names"]) >= M.SIM_THRESHOLD for r in reps):
            reps.append(s)
    return len(reps)


def main(work: str) -> None:
    """Run the checks."""
    points = BM.load_points(f"{work}/points.csv")
    con = duckdb.connect()
    permits = BM.load_permits(points)
    buildings = BM.load_buildings(f"{work}/raw/overture_buildings.parquet", points)
    rnd = random.Random(7)
    agree_rows, pos_rows, dup_rows, floor_rows = [], [], [], []
    name_samples = []
    for p in points:
        k = p["point"]
        fr = BM.Frame(p["lat"], p["lon"])
        grid = BM.Grid(40.0)
        for b in buildings[k]:
            grid.add(b, b.bbox)
        data = {"overture": BM.load_overture_food(con, p), "fsq": BM.load_fsq_food(con, p), "permit": permits[k]}
        for shops in data.values():
            for s in shops:
                BM.parse_shop(s)
                BM.assign_building(s, fr, grid)
            BM.address_keys(shops)
        ov = [s for s in data["overture"] if s["dist"] <= BM.R_STUDY]

        # 1. address-derived building name vs OSM name (footprints with 2+ Overture food shops)
        by_b = collections.defaultdict(list)
        for s in ov:
            if s["bld"] is not None:
                by_b[s["bld"].id].append(s)
        names = collections.defaultdict(collections.Counter)
        for src in ("overture", "fsq", "permit"):
            for s in data[src]:
                if s["bld"] is not None and s["building"]:
                    names[s["bld"].id][s["building"]] += 1
        bobj = {b.id: b for b in buildings[k]}
        both = agree = 0
        for bid, g in by_b.items():
            if len(g) < 2 or not names.get(bid):
                continue
            top = names[bid].most_common(1)[0][0]
            if bobj[bid].name:
                both += 1
                sim = max(name_sim(n, bobj[bid].name) for n, _ in names[bid].most_common(3))
                agree += sim >= 0.5
                name_samples.append((k, "both", len(g), bobj[bid].name, top, f"{sim:.2f}"))
            else:
                name_samples.append((k, "addr_only", len(g), "", top, ""))
        agree_rows.append({"point": k, "buildings_both": both, "agree": agree, "share": BM.pct(agree, both)})

        # 2. position quality: shops sharing an address block, how many sit in the group's main footprint
        for src in ("overture", "fsq", "permit"):
            st = [s for s in data[src] if s["dist"] <= BM.R_STUDY and s["akey"]]
            ga = collections.defaultdict(list)
            for s in st:
                ga[s["akey"]].append(s)
            tot = main_n = 0
            spread = []
            for g in ga.values():
                if len(g) < 2:
                    continue
                ids = collections.Counter(s["bld"].id if s["bld"] is not None else None for s in g)
                top_id, top_n = ids.most_common(1)[0]
                if top_id is None:
                    continue
                tot += len(g)
                main_n += top_n
                cx = statistics.mean(s["x"] for s in g)
                cy = statistics.mean(s["y"] for s in g)
                spread.extend(((s["x"] - cx) ** 2 + (s["y"] - cy) ** 2) ** 0.5 for s in g)
            pos_rows.append({
                "point": k, "src": src, "shops_in_multi_groups": tot, "in_main_footprint": main_n,
                "share": BM.pct(main_n, tot), "median_m_from_group_center": round(statistics.median(spread), 1) if spread else "",
                "p90_m": round(sorted(spread)[int(len(spread) * 0.9)], 1) if spread else "",
            })

        # 3. duplicates and shops that FSQ also has (more likely to be real and open)
        for label, subset in (
            ("overture", ov),
            ("overture_also_in_fsq", [s for s in ov if M.find_match(s, data["fsq"], BM.MATCH_DIST)[0] is not None]),
        ):
            g = collections.defaultdict(list)
            for s in subset:
                if s["bld"] is not None:
                    g[s["bld"].id].append(s)
            raw = [len(v) for v in g.values()]
            dd = [dedup(v) for v in g.values()]
            dup_rows.append({
                "point": k, "set": label, "shops": len(subset), "in_footprint": sum(raw), "footprints": len(raw),
                "fp_5plus_raw": sum(1 for n in raw if n >= 5), "shops_in_5plus_raw": sum(n for n in raw if n >= 5),
                "fp_5plus_dedup": sum(1 for n in dd if n >= 5), "shops_in_5plus_dedup": sum(n for n in dd if n >= 5),
                "dedup_total": sum(dd), "max_raw": max(raw) if raw else 0, "max_dedup": max(dd) if dd else 0,
            })

        # 4. floors: where the permit shops actually are, and which floors Overture states
        for src in ("permit", "overture"):
            st = [s for s in data[src] if s["dist"] <= BM.R_STUDY]
            c = collections.Counter()
            for s in st:
                f = s["floor"]
                c["unknown" if f is None else "B" if f < 0 else "1F" if f == 1 else "2F+"] += 1
            floor_rows.append({"point": k, "src": src, "shops": len(st), **{x: c[x] for x in ("1F", "2F+", "B", "unknown")}})

    def dump(name: str, rows: list[dict]) -> None:
        keys = list(rows[0].keys())
        with open(f"{work}/out/{name}.csv", "w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=keys)
            w.writeheader()
            w.writerows(rows)
        print(f"== {name}")
        print(",".join(keys))
        for r in rows:
            print(",".join(str(r[x]) for x in keys))

    dump("extra_name_agree", agree_rows)
    dump("extra_position", pos_rows)
    dump("extra_dedup", dup_rows)
    dump("extra_floors", floor_rows)
    with open(f"{work}/out/name_samples.tsv", "w", encoding="utf-8") as f:
        for r in name_samples:
            f.write("\t".join(str(x) for x in r) + "\n")
    rnd.shuffle(name_samples)
    print("== disagreeing names (sample)")
    for r in [x for x in name_samples if x[1] == "both" and float(x[5]) < 0.5][:25]:
        print(r)
    print("== address-only names (sample)")
    for r in [x for x in name_samples if x[1] == "addr_only"][:40]:
        print(r)


if __name__ == "__main__":
    main(sys.argv[1])
