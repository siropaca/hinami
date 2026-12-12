"""Measure whether open data supports a "town -> building -> floor -> shop" place model.

Usage:
  python -I building_measure.py <work_dir>

<work_dir> holds points.csv, raw/overture_buildings.parquet (overture_buildings.py) and raw/osm.json
(osm_query.py). Shops come from the Overture places and FSQ OS Places extracts of the earlier studies,
and the MHLW food business permit list (飲食店営業, with 方書 = building / room line).

Writes CSV summaries to <work_dir>/out and prints them.
"""
import collections
import csv
import json
import math
import os
import re
import statistics
import sys
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import duckdb  # noqa: E402

import addr  # noqa: E402
import matcher as M  # noqa: E402

# The working folder holding the downloaded data (not in the repository).
SCRATCH = os.environ.get("HINAMI_SCRATCH", "scratchpad")
OVERTURE_PLACES = f"{SCRATCH}/map-places/data/overture_jp_bbox.parquet"
FSQ_PLACES = f"{SCRATCH}/shops/fsq_measure/fsq_jp_bbox_2025-02-06.parquet"
PERMIT_DIR = f"{SCRATCH}/shops/jp/ifas_all"
PERMIT_FILES = ["13113", "13104", "13103", "13115", "14100", "13101", "13102", "13110"]

R_STUDY = 300.0  # shops counted
R_CONTEXT = 430.0  # shops that can be candidates around an offset position
OFFSETS = [0.0, 15.0, 30.0, 50.0]
N_DIRECTIONS = 4
MATCH_DIST = 80.0

OSM_FOOD_AMENITY = {"restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court", "biergarten"}
OSM_FOOD_SHOP = {"bakery", "pastry", "confectionery", "coffee", "tea", "deli", "chocolate"}


# ---------------------------------------------------------------- geometry


class Frame:
    """Local equirectangular frame in meters around a point."""

    def __init__(self, lat: float, lon: float) -> None:
        self.lat0, self.lon0 = lat, lon
        self.kx = 111_320.0 * math.cos(math.radians(lat))
        self.ky = 110_540.0

    def xy(self, lat: float, lon: float) -> tuple[float, float]:
        """Project (lat, lon) to local meters."""
        return (lon - self.lon0) * self.kx, (lat - self.lat0) * self.ky


def parse_wkt(wkt: str) -> list[list[list[tuple[float, float]]]]:
    """Parse POLYGON / MULTIPOLYGON WKT into polygons -> rings -> (lon, lat)."""
    body = wkt[wkt.index("("):]
    polys: list[list[list[tuple[float, float]]]] = []
    if wkt.startswith("MULTIPOLYGON"):
        parts = re.findall(r"\(\((.*?)\)\)", body)
    else:
        parts = [body.strip()[2:-2]]
    for part in parts:
        rings = []
        for ring in part.split("), ("):
            pts = []
            for pair in ring.strip("()").split(","):
                x, y = pair.split()
                pts.append((float(x), float(y)))
            rings.append(pts)
        polys.append(rings)
    return polys


def ring_area(r: list[tuple[float, float]]) -> float:
    """Signed shoelace area of a ring (local meters)."""
    return 0.5 * sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))


def in_ring(x: float, y: float, r: list[tuple[float, float]]) -> bool:
    """Ray-casting point-in-ring test."""
    inside = False
    for i in range(len(r) - 1):
        (x1, y1), (x2, y2) = r[i], r[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def seg_dist(x: float, y: float, a: tuple[float, float], b: tuple[float, float]) -> float:
    """Distance from (x, y) to segment ab."""
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == 0 and dy == 0:
        return math.hypot(x - x1, y - y1)
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))


class Building:
    """A building footprint in local meters."""

    def __init__(self, bid: str, polys: list, name: str, levels: int | None, cls: str, frame: Frame) -> None:
        self.id, self.name, self.levels, self.cls = bid, name, levels, cls
        self.polys = [[[frame.xy(lat, lon) for lon, lat in ring] for ring in poly] for poly in polys]
        xs = [p[0] for poly in self.polys for p in poly[0]]
        ys = [p[1] for poly in self.polys for p in poly[0]]
        self.bbox = (min(xs), min(ys), max(xs), max(ys))
        self.area = sum(abs(ring_area(poly[0])) - sum(abs(ring_area(h)) for h in poly[1:]) for poly in self.polys)
        self.cx, self.cy = (self.bbox[0] + self.bbox[2]) / 2, (self.bbox[1] + self.bbox[3]) / 2

    def contains(self, x: float, y: float) -> bool:
        """Point-in-polygon including holes."""
        b = self.bbox
        if not (b[0] <= x <= b[2] and b[1] <= y <= b[3]):
            return False
        for poly in self.polys:
            if in_ring(x, y, poly[0]) and not any(in_ring(x, y, h) for h in poly[1:]):
                return True
        return False

    def bbox_dist(self, x: float, y: float) -> float:
        """Distance to the bounding box (lower bound of the true distance)."""
        b = self.bbox
        dx = max(b[0] - x, 0.0, x - b[2])
        dy = max(b[1] - y, 0.0, y - b[3])
        return math.hypot(dx, dy)

    def dist(self, x: float, y: float) -> float:
        """Distance to the footprint (0 inside)."""
        if self.contains(x, y):
            return 0.0
        best = float("inf")
        for poly in self.polys:
            for ring in poly:
                for i in range(len(ring) - 1):
                    d = seg_dist(x, y, ring[i], ring[i + 1])
                    if d < best:
                        best = d
        return best


class Grid:
    """Uniform grid index of objects with bboxes (local meters)."""

    def __init__(self, cell: float = 40.0) -> None:
        self.cell = cell
        self.cells: dict[tuple[int, int], list] = collections.defaultdict(list)

    def add(self, obj, bbox: tuple[float, float, float, float]) -> None:
        """Insert obj into every cell its bbox touches."""
        c = self.cell
        for i in range(int(math.floor(bbox[0] / c)), int(math.floor(bbox[2] / c)) + 1):
            for j in range(int(math.floor(bbox[1] / c)), int(math.floor(bbox[3] / c)) + 1):
                self.cells[(i, j)].append(obj)

    def near(self, x: float, y: float, r: float) -> list:
        """Objects whose cells are within r of (x, y) (deduplicated)."""
        c = self.cell
        seen, out = set(), []
        for i in range(int(math.floor((x - r) / c)), int(math.floor((x + r) / c)) + 1):
            for j in range(int(math.floor((y - r) / c)), int(math.floor((y + r) / c)) + 1):
                for o in self.cells.get((i, j), ()):
                    if id(o) not in seen:
                        seen.add(id(o))
                        out.append(o)
        return out


# ---------------------------------------------------------------- loading


def load_points(path: str) -> list[dict]:
    """Read points.csv."""
    with open(path, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["lat"], r["lon"] = float(r["lat"]), float(r["lon"])
    return rows


def bbox_q(p: dict, r: float) -> tuple[float, float, float, float]:
    """lat/lon box of +-r meters around p."""
    dlat = r / 110_540.0
    dlon = r / (111_320.0 * math.cos(math.radians(p["lat"])))
    return p["lat"] - dlat, p["lat"] + dlat, p["lon"] - dlon, p["lon"] + dlon


def load_overture_food(con, p: dict) -> list[dict]:
    """Overture food & drink places within R_CONTEXT of p."""
    a, b, c, d = bbox_q(p, R_CONTEXT)
    rows = con.execute(
        f"""SELECT id, names.primary, map_values(names.common), brand.names.primary, taxonomy.primary,
                   taxonomy.hierarchy, addresses, lat, lon, list_transform(sources, lambda s: s.dataset), confidence
            FROM read_parquet('{OVERTURE_PLACES}') WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?""",
        [a, b, c, d],
    ).fetchall()
    out = []
    for oid, primary, common, brand, tprimary, hier, addrs, lat, lon, ds, conf in rows:
        hier = hier or []
        if not hier or hier[0] != "food_and_drink" or tprimary == "internet_cafe":
            continue
        dist = M.haversine(p["lat"], p["lon"], lat, lon)
        if dist > R_CONTEXT:
            continue
        a0 = (addrs or [{}])[0] or {}
        raw = [n for n in [primary, brand] + list(common or []) if n]
        out.append({
            "src": "overture", "id": oid, "name": primary or "", "names": M.name_variants(raw), "cat": tprimary or "",
            "lat": lat, "lon": lon, "dist": dist, "address": a0.get("freeform") or "",
            "postcode": a0.get("postcode") or "", "datasets": sorted(set(ds or [])), "conf": conf or 0.0,
            "has_ja": bool(M.CJK_RE.search(primary or "")),
        })
    return out


def load_fsq_food(con, p: dict) -> list[dict]:
    """FSQ OS Places (2025-02) food & drink, not marked closed, within R_CONTEXT of p."""
    a, b, c, d = bbox_q(p, R_CONTEXT)
    rows = con.execute(
        f"""SELECT fsq_place_id, name, latitude, longitude, address, locality, postcode, fsq_category_labels
            FROM read_parquet('{FSQ_PLACES}')
            WHERE country='JP' AND date_closed IS NULL AND latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?
              AND list_has_any(list_transform(fsq_category_labels, lambda x: split_part(x,' > ',1)),
                               ['Dining and Drinking'])""",
        [a, b, c, d],
    ).fetchall()
    out = []
    for fid, name, lat, lon, address, locality, postcode, labels in rows:
        dist = M.haversine(p["lat"], p["lon"], lat, lon)
        if dist > R_CONTEXT:
            continue
        out.append({
            "src": "fsq", "id": fid, "name": name or "", "names": M.name_variants([name] if name else []),
            "cat": (labels or [""])[0].split(" > ")[-1], "lat": lat, "lon": lon, "dist": dist,
            "address": address or "", "postcode": postcode or "", "has_ja": bool(M.CJK_RE.search(name or "")),
        })
    return out


def load_osm(path: str, points: list[dict]) -> tuple[dict, dict]:
    """OSM food POIs (with level / addr:floor) and building ways per point."""
    with open(path, encoding="utf-8") as f:
        els = json.load(f)["elements"]
    pois = {p["point"]: [] for p in points}
    bld = {p["point"]: [] for p in points}
    for e in els:
        t = e.get("tags", {})
        if "geometry" in e and "building" in t:
            lat = sum(g["lat"] for g in e["geometry"]) / len(e["geometry"])
            lon = sum(g["lon"] for g in e["geometry"]) / len(e["geometry"])
            for p in points:
                if M.haversine(p["lat"], p["lon"], lat, lon) <= 550:
                    bld[p["point"]].append(e)
            continue
        if not (t.get("amenity") in OSM_FOOD_AMENITY or t.get("shop") in OSM_FOOD_SHOP):
            continue
        lat = e.get("lat", e.get("center", {}).get("lat"))
        lon = e.get("lon", e.get("center", {}).get("lon"))
        if lat is None:
            continue
        raw = [t[k] for k in M.OSM_NAME_KEYS if t.get(k)]
        for p in points:
            dist = M.haversine(p["lat"], p["lon"], lat, lon)
            if dist <= R_CONTEXT:
                fl = None
                for k in ("addr:floor", "level"):
                    v = (t.get(k) or "").split(";")[0].strip()
                    if re.fullmatch(r"-?\d+(\.\d+)?", v):
                        n = int(float(v))
                        # OSM "level" counts the ground floor as 0 in many places, addr:floor as written
                        fl = n if k == "addr:floor" else (n + 1 if n >= 0 else n)
                        break
                pois[p["point"]].append({
                    "src": "osm", "id": f"{e['type']}/{e['id']}", "name": t.get("name", ""),
                    "names": M.name_variants(raw), "lat": lat, "lon": lon, "dist": dist, "floor": fl,
                    "has_level": bool(t.get("level") or t.get("addr:floor")),
                    "housenumber": t.get("addr:housenumber", ""),
                })
    return pois, bld


def load_permits(points: list[dict]) -> dict[str, list[dict]]:
    """MHLW permit rows (飲食店営業, not closed) within R_CONTEXT of each point."""
    out = {p["point"]: [] for p in points}
    seen = set()
    for code in PERMIT_FILES:
        path = f"{PERMIT_DIR}/{code}.csv"
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                if "飲食店営業" not in r["営業の種類"] or r["廃業年月日"]:
                    continue
                try:
                    lat, lon = float(r["緯度"]), float(r["経度"])
                except ValueError:
                    continue
                key = (r["行番号"], r["自治体コード"])
                if key in seen:
                    continue
                seen.add(key)
                for p in points:
                    dist = M.haversine(p["lat"], p["lon"], lat, lon)
                    if dist <= R_CONTEXT:
                        name = r["営業施設名称、屋号又は商号"]
                        out[p["point"]].append({
                            "src": "permit", "id": r["行番号"], "name": name, "names": M.name_variants([name]),
                            "lat": lat, "lon": lon, "dist": dist, "address": r["営業施設所在地"],
                            "katagaki": r["営業施設方書"], "postcode": "", "has_ja": True,
                        })
    return out


def load_buildings(path: str, points: list[dict]) -> dict[str, list[Building]]:
    """Overture buildings per point (local frame)."""
    con = duckdb.connect()
    rows = con.execute(
        f"""SELECT id, names.primary, num_floors, class, wkt, xmin, ymin, xmax, ymax,
                   list_transform(sources, lambda s: s.dataset)
            FROM read_parquet('{path}')"""
    ).fetchall()
    out = {p["point"]: [] for p in points}
    for p in points:
        fr = Frame(p["lat"], p["lon"])
        a, b, c, d = bbox_q(p, 560)
        for bid, name, floors, cls, wkt, xmin, ymin, xmax, ymax, ds in rows:
            if xmax < c or xmin > d or ymax < a or ymin > b:
                continue
            if not wkt.startswith(("POLYGON", "MULTIPOLYGON")):
                continue
            bl = Building(bid, parse_wkt(wkt), name or "", floors, cls or "", fr)
            bl.datasets = ds
            out[p["point"]].append(bl)
    return out


# ---------------------------------------------------------------- address helpers


def parse_shop(s: dict) -> None:
    """Attach parsed address fields to a shop dict."""
    if s["src"] == "permit":
        pa = addr.parse(s["address"])
        kat = addr.normalize(s.get("katagaki") or "")
        extra = (pa["rest"] + " " + kat).strip()
        fl, how = addr.read_floor(extra)
        bname = addr.strip_tokens(extra)
        s.update(town=pa["town"], town_latin=pa["town_latin"], nums=pa["nums"], building=bname, floor=fl,
                 floor_how=how, form=pa["form"])
        return
    pa = addr.parse(s.get("address", ""))
    s.update(town=pa["town"], town_latin=pa["town_latin"], nums=pa["nums"], building=pa["building"],
             floor=pa["floor"], floor_how=pa["floor_how"], form=pa["form"])


def address_keys(shops: list[dict]) -> None:
    """Give shops a block-level key (town + 丁目-番-号) when the address reaches the 号.

    Also drops town words from building names ("Nishiogikita ブックス..." -> "ブックス...").
    """
    pc_town: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
    for s in shops:
        if s["town"] and s.get("postcode"):
            pc_town[s["postcode"]][addr.town_key(s["town"])] += 1
    latin_town: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
    for s in shops:
        if s.get("town_latin") and s.get("postcode") in pc_town:
            latin_town[addr.town_key(s["town_latin"])][pc_town[s["postcode"]].most_common(1)[0][0]] += 1
    town_words = set()
    for s in shops:
        for t in (s["town"], s.get("town_latin", "")):
            if t:
                town_words.add(addr.normalize(t).lower())
    three = collections.Counter()
    total = collections.Counter()
    for s in shops:
        if s["town"]:
            t = addr.town_key(s["town"])
        elif s.get("postcode") in pc_town:
            t = pc_town[s["postcode"]].most_common(1)[0][0]
        elif s.get("town_latin"):
            lt = addr.town_key(s["town_latin"])
            t = latin_town[lt].most_common(1)[0][0] if lt in latin_town else lt
        else:
            t = ""
        s["town_c"] = t
        if t:
            total[t] += 1
            if len(s["nums"]) >= 3:
                three[t] += 1
        if s["building"]:
            words = [w for w in s["building"].split() if w.lower().strip(".,") not in town_words]
            cleaned = " ".join(words)
            s["building"] = cleaned if sum(1 for c in cleaned if c.isalpha()) >= 2 else ""
    for s in shops:
        t, n = s["town_c"], s["nums"]
        uses_chome = total[t] and three[t] / total[t] >= 0.3
        if s["form"] in ("ja_chome", "en_chome") and len(n) < 3:
            s["akey"] = None
        elif t and (len(n) >= 3 or (len(n) == 2 and not uses_chome)):
            s["akey"] = (t, tuple(n[:3]))
        else:
            s["akey"] = None


# ---------------------------------------------------------------- measures


def pct(a: float, b: float) -> str:
    """Format a share."""
    return f"{100 * a / b:.0f}%" if b else "—"


def size_bucket(n: int) -> str:
    """Bucket a group size."""
    return "1" if n == 1 else "2" if n == 2 else "3-4" if n <= 4 else "5-9" if n <= 9 else "10+"


def group_stats(groups: dict, label: str) -> dict:
    """Distribution of shops per group (building / address)."""
    sizes = [len(v) for v in groups.values()]
    shops = sum(sizes)
    by = collections.Counter()
    shops_by = collections.Counter()
    for n in sizes:
        by[size_bucket(n)] += 1
        shops_by[size_bucket(n)] += n
    return {
        "label": label, "groups": len(sizes), "shops": shops,
        **{f"g_{k}": by[k] for k in ["1", "2", "3-4", "5-9", "10+"]},
        **{f"s_{k}": shops_by[k] for k in ["1", "2", "3-4", "5-9", "10+"]},
        "median_shops_per_shop": statistics.median([n for n in sizes for _ in range(n)]) if sizes else 0,
    }


def assign_building(s: dict, frame: Frame, grid: Grid) -> None:
    """Find the smallest building containing the shop, and the nearest building distance."""
    x, y = frame.xy(s["lat"], s["lon"])
    s["x"], s["y"] = x, y
    cands = grid.near(x, y, 60.0)
    inside = [b for b in cands if b.contains(x, y)]
    if inside:
        s["bld"] = min(inside, key=lambda b: b.area)
        s["bld_dist"] = 0.0
        return
    best, bd = None, float("inf")
    for b in cands:
        if b.bbox_dist(x, y) < bd:
            d = b.dist(x, y)
            if d < bd:
                best, bd = b, d
    s["bld"] = None
    s["near_bld"], s["bld_dist"] = best, bd


def top_buildings(x: float, y: float, grid: Grid, k: int = 3) -> list[tuple[float, float, Building]]:
    """Nearest k buildings to (x, y) by footprint distance (ties inside: smaller area first)."""
    cands = grid.near(x, y, 120.0)
    cands.sort(key=lambda b: b.bbox_dist(x, y))
    best: list[tuple[float, float, Building]] = []
    for b in cands:
        if len(best) >= k and b.bbox_dist(x, y) > best[-1][0]:
            break
        d = b.dist(x, y)
        best.append((d, b.area, b))
        best.sort(key=lambda t: (t[0], t[1]))
        best = best[:k]
    return best


def shop_hit(x: float, y: float, target: dict, shops_grid: Grid, k: int) -> float:
    """Expected chance that target is among the k nearest shops (ties shared evenly)."""
    dt = math.hypot(x - target["x"], y - target["y"])
    less, equal = 0, 0
    for s in shops_grid.near(x, y, dt + 0.5):
        d = math.hypot(x - s["x"], y - s["y"])
        if d < dt - 1e-6:
            less += 1
        elif d <= dt + 1e-6:
            equal += 1
    equal = max(equal, 1)
    return max(0.0, min(1.0, (k - less) / equal))


def main(work: str) -> None:
    """Run all measures."""
    points = load_points(f"{work}/points.csv")
    outdir = f"{work}/out"
    os.makedirs(outdir, exist_ok=True)
    con = duckdb.connect()
    osm_pois, osm_bld = load_osm(f"{work}/raw/osm.json", points)
    permits = load_permits(points)
    buildings = load_buildings(f"{work}/raw/overture_buildings.parquet", points)

    q1_rows, q2_rows, q3_rows, q4_rows, q5_rows, top_rows, osm_rows = [], [], [], [], [], [], []
    samples = []
    for p in points:
        k = p["point"]
        fr = Frame(p["lat"], p["lon"])
        bgrid = Grid(40.0)
        for b in buildings[k]:
            bgrid.add(b, b.bbox)
        data = {
            "overture": load_overture_food(con, p),
            "fsq": load_fsq_food(con, p),
            "permit": permits[k],
        }
        for src, shops in data.items():
            for s in shops:
                parse_shop(s)
                assign_building(s, fr, bgrid)
            address_keys(shops)
        for s in osm_pois[k]:
            assign_building(s, fr, bgrid)

        # ---- Q1: building name / floor in the address string
        for src, shops in list(data.items()) + [("osm", osm_pois[k])]:
            st = [s for s in shops if s["dist"] <= R_STUDY]
            n = len(st)
            if src == "osm":
                q1_rows.append({
                    "point": k, "src": src, "shops": n, "address": sum(1 for s in st if s["housenumber"]),
                    "building_name": "", "floor_explicit": sum(1 for s in st if s["has_level"]), "floor_room": 0,
                    "floor_any": sum(1 for s in st if s["has_level"]), "name_or_floor": "", "block_key": "",
                })
                continue
            q1_rows.append({
                "point": k, "src": src, "shops": n,
                "address": sum(1 for s in st if (s.get("address") or "").strip()),
                "building_name": sum(1 for s in st if s["building"]),
                "floor_explicit": sum(1 for s in st if s["floor_how"] == "explicit"),
                "floor_room": sum(1 for s in st if s["floor_how"] == "room"),
                "floor_any": sum(1 for s in st if s["floor"] is not None),
                "name_or_floor": sum(1 for s in st if s["building"] or s["floor"] is not None),
                "block_key": sum(1 for s in st if s["akey"]),
            })
            if src in ("overture", "fsq"):
                for s in st[:400]:
                    if s["building"] or s["floor"] is not None:
                        samples.append((k, src, s["address"], s["building"], s["floor"], s["floor_how"]))

        # ---- combined floor for Overture shops (own, FSQ, OSM, permit matches)
        ov = data["overture"]
        study_ov = [s for s in ov if s["dist"] <= R_STUDY]
        for s in study_ov:
            s["floor_c"] = s["floor"]
            s["bname_c"] = s["building"]
            s["floor_from"] = "overture" if s["floor"] is not None else ""
            for other in ("fsq", "osm", "permit"):
                cands = data[other] if other != "osm" else osm_pois[k]
                m, _, _, _ = M.find_match(s, cands, MATCH_DIST)
                s[f"m_{other}"] = m
                if m is None:
                    continue
                if s["floor_c"] is None and m.get("floor") is not None:
                    s["floor_c"] = m["floor"]
                    s["floor_from"] = other
                if not s["bname_c"] and m.get("building"):
                    s["bname_c"] = m["building"]
        n = len(study_ov)
        q1_rows.append({
            "point": k, "src": "overture+matches", "shops": n, "address": "",
            "building_name": sum(1 for s in study_ov if s["bname_c"]), "floor_explicit": "", "floor_room": "",
            "floor_any": sum(1 for s in study_ov if s["floor_c"] is not None),
            "name_or_floor": sum(1 for s in study_ov if s["bname_c"] or s["floor_c"] is not None), "block_key": "",
            "matched_fsq": sum(1 for s in study_ov if s["m_fsq"]),
            "matched_permit": sum(1 for s in study_ov if s["m_permit"]),
            "matched_osm": sum(1 for s in study_ov if s["m_osm"]),
        })

        # ---- Q2: grouping by address block and by building footprint
        for src in ("overture", "fsq", "permit"):
            st = [s for s in data[src] if s["dist"] <= R_STUDY]
            ga = collections.defaultdict(list)
            for s in st:
                if s["akey"]:
                    ga[s["akey"]].append(s)
            gb = collections.defaultdict(list)
            for s in st:
                if s["bld"] is not None:
                    gb[s["bld"].id].append(s)
            ra = group_stats(ga, "address")
            rb = group_stats(gb, "footprint")
            for r, keyed in ((ra, sum(1 for s in st if s["akey"])), (rb, sum(1 for s in st if s["bld"] is not None))):
                q2_rows.append({"point": k, "src": src, "shops_total": len(st), "shops_keyed": keyed, **r})
            # agreement: shops sharing an address block that also share a footprint
            pairs = same = 0
            for g in ga.values():
                for i in range(len(g)):
                    for j in range(i + 1, len(g)):
                        if g[i]["bld"] is not None and g[j]["bld"] is not None:
                            pairs += 1
                            same += g[i]["bld"] is g[j]["bld"]
            q2_rows.append({"point": k, "src": src, "label": "agree_pairs", "groups": pairs, "shops": same})

        # ---- Q3: building names, for footprints that hold Overture food shops
        by_b = collections.defaultdict(list)
        for s in study_ov:
            if s["bld"] is not None:
                by_b[s["bld"].id].append(s)
        # names from shop addresses of any source inside the same footprint
        addr_names = collections.defaultdict(collections.Counter)
        for src in ("overture", "fsq", "permit"):
            for s in data[src]:
                if s["bld"] is not None and s["building"]:
                    addr_names[s["bld"].id][s["building"]] += 1
        bobj = {b.id: b for b in buildings[k]}
        for label, cond in (("all", lambda n: n >= 1), ("2+", lambda n: n >= 2), ("5+", lambda n: n >= 5)):
            ids = [bid for bid, g in by_b.items() if cond(len(g))]
            shops_n = sum(len(by_b[b]) for b in ids)
            osm_named = [b for b in ids if bobj[b].name]
            addr_named = [b for b in ids if addr_names.get(b)]
            either = [b for b in ids if bobj[b].name or addr_names.get(b)]
            q3_rows.append({
                "point": k, "buildings": label, "n": len(ids), "shops": shops_n,
                "osm_name": len(osm_named), "osm_name_shops": sum(len(by_b[b]) for b in osm_named),
                "addr_name": len(addr_named), "addr_name_shops": sum(len(by_b[b]) for b in addr_named),
                "either": len(either), "either_shops": sum(len(by_b[b]) for b in either),
                "levels_known": sum(1 for b in ids if bobj[b].levels),
            })
        # top buildings by shop count, for the report
        for bid, g in sorted(by_b.items(), key=lambda t: -len(t[1]))[:12]:
            b = bobj[bid]
            fl = sum(1 for s in g if s["floor_c"] is not None)
            an = addr_names.get(bid)
            top_rows.append({
                "point": k, "shops": len(g), "with_floor": fl, "osm_name": b.name,
                "addr_name": an.most_common(1)[0][0] if an else "", "levels": b.levels or "", "class": b.cls,
                "area_m2": round(b.area), "cats": len({s["cat"] for s in g}),
            })

        # ---- Q4: guessing the building vs the shop from an offset position
        ctx = data["overture"]
        sgrid = Grid(30.0)
        for s in ctx:
            sgrid.add(s, (s["x"], s["y"], s["x"], s["y"]))
        tests = [s for s in study_ov if s["bld"] is not None]
        shops_in_b = collections.Counter(s["bld"].id for s in ctx if s["bld"] is not None)
        sbgrid = Grid(40.0)  # only footprints that hold a food shop (what a board would offer)
        for b in buildings[k]:
            if shops_in_b[b.id]:
                sbgrid.add(b, b.bbox)
        for off in OFFSETS:
            acc = collections.defaultdict(float)
            boards1, boards3, within50, boards3s, bcounts = [], [], [], [], []
            cnt = 0
            for s in tests:
                rot = (zlib.crc32(s["id"].encode()) % 3600) / 3600 * 2 * math.pi
                dirs = 1 if off == 0 else N_DIRECTIONS
                for i in range(dirs):
                    ang = rot + i * 2 * math.pi / N_DIRECTIONS
                    x, y = s["x"] + off * math.cos(ang), s["y"] + off * math.sin(ang)
                    tb = top_buildings(x, y, bgrid, 3)
                    ids = [t[2].id for t in tb]
                    acc["b1"] += ids[:1] == [s["bld"].id]
                    acc["b3"] += s["bld"].id in ids
                    ids_s = [t[2].id for t in top_buildings(x, y, sbgrid, 3)]
                    acc["sb1"] += ids_s[:1] == [s["bld"].id]
                    acc["sb3"] += s["bld"].id in ids_s
                    boards3s.append(sum(shops_in_b[i2] for i2 in ids_s))
                    acc["sL"] += shop_hit(x, y, s, sgrid, boards3s[-1])  # same list length as the 3-building board
                    # can the building be stated? only one shop building inside the error circle (radius = offset)
                    r = max(off, 1.0)
                    nb = sum(1 for b in sbgrid.near(x, y, r) if b.bbox_dist(x, y) <= r and b.dist(x, y) <= r)
                    ns = sum(1 for o in sgrid.near(x, y, r) if math.hypot(x - o["x"], y - o["y"]) <= r)
                    acc["one_bld"] += nb == 1
                    acc["one_shop"] += ns == 1
                    bcounts.append(nb)
                    acc["s1"] += shop_hit(x, y, s, sgrid, 1)
                    acc["s3"] += shop_hit(x, y, s, sgrid, 3)
                    acc["s5"] += shop_hit(x, y, s, sgrid, 5)
                    acc["s10"] += shop_hit(x, y, s, sgrid, 10)
                    boards1.append(shops_in_b[ids[0]] if ids else 0)
                    boards3.append(sum(shops_in_b[i2] for i2 in ids))
                    within50.append(sum(1 for o in sgrid.near(x, y, 50) if math.hypot(x - o["x"], y - o["y"]) <= 50))
                    cnt += 1
            q4_rows.append({
                "point": k, "offset_m": off, "trials": cnt, "shops": len(tests),
                **{key: f"{100 * acc[key] / cnt:.1f}" for key in ("b1", "b3", "sb1", "sb3", "s1", "s3", "s5", "s10", "sL", "one_bld", "one_shop")},
                "shop_blds_in_circle_median": statistics.median(bcounts),
                "board1_median": statistics.median(boards1), "board3_median": statistics.median(boards3),
                "board3_shopbld_median": statistics.median(boards3s),
                "shops50_median": statistics.median(within50),
            })

        # ---- Q5: what a building's board can be ordered by
        for label, lo in (("2+", 2), ("5+", 5)):
            ids = [bid for bid, g in by_b.items() if len(g) >= lo]
            rows = []
            for bid in ids:
                g = by_b[bid]
                floor_share = sum(1 for s in g if s["floor_c"] is not None) / len(g)
                ja_share = sum(1 for s in g if s["has_ja"]) / len(g)
                cats = collections.Counter(s["cat"] for s in g)
                broad = sum(v for c, v in cats.items() if c in M.OVERTURE_BROAD_RESTAURANT or c in ("bar", "cafe"))
                rows.append((floor_share, ja_share, len(cats), len(g), broad / len(g)))
            if not rows:
                continue
            q5_rows.append({
                "point": k, "buildings": label, "n": len(rows),
                "floor_all": sum(1 for r in rows if r[0] == 1.0), "floor_half": sum(1 for r in rows if r[0] >= 0.5),
                "floor_none": sum(1 for r in rows if r[0] == 0.0),
                "shop_floor_share": f"{100 * sum(r[0] * r[3] for r in rows) / sum(r[3] for r in rows):.0f}%",
                "ja_name_share": f"{100 * sum(r[1] * r[3] for r in rows) / sum(r[3] for r in rows):.0f}%",
                "median_distinct_cats": statistics.median(r[2] for r in rows),
                "median_shops": statistics.median(r[3] for r in rows),
                "broad_cat_share": f"{100 * sum(r[4] * r[3] for r in rows) / sum(r[3] for r in rows):.0f}%",
            })

        # ---- coverage: how many shops sit inside a footprint
        for src in ("overture", "fsq", "permit"):
            st = [s for s in data[src] if s["dist"] <= R_STUDY]
            inside = sum(1 for s in st if s["bld"] is not None)
            near5 = sum(1 for s in st if s["bld"] is None and s["bld_dist"] <= 5)
            osm_rows.append({"point": k, "src": src, "shops": len(st), "inside": inside, "outside_within5m": near5})
        osm_rows.append({
            "point": k, "src": "buildings_300m", "shops": sum(1 for b in buildings[k] if math.hypot(b.cx, b.cy) <= R_STUDY),
            "inside": sum(1 for b in buildings[k] if math.hypot(b.cx, b.cy) <= R_STUDY and b.name),
            "outside_within5m": sum(1 for b in buildings[k] if math.hypot(b.cx, b.cy) <= R_STUDY and b.levels),
        })

    def dump(name: str, rows: list[dict]) -> None:
        keys: list[str] = []
        for r in rows:
            for kk in r:
                if kk not in keys:
                    keys.append(kk)
        with open(f"{outdir}/{name}.csv", "w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=keys)
            w.writeheader()
            w.writerows(rows)
        print(f"== {name}")
        print(",".join(keys))
        for r in rows:
            print(",".join(str(r.get(kk, "")) for kk in keys))

    dump("q1_address", q1_rows)
    dump("q2_groups", q2_rows)
    dump("q3_names", q3_rows)
    dump("q4_inference", q4_rows)
    dump("q5_board", q5_rows)
    dump("coverage", osm_rows)
    dump("top_buildings", top_rows)
    with open(f"{outdir}/address_samples.tsv", "w", encoding="utf-8") as f:
        for r in samples:
            f.write("\t".join(str(x) for x in r) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
