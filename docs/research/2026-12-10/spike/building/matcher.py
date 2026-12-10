"""Compare open-data POIs (OSM, Overture, Overture's Foursquare-sourced part) with Apple MapKit.

Usage:
  python analyze.py <points.csv> <apple_dir> <osm_all.json> <overture_jp.parquet> <out_dir> [apple_en_dir]
  python analyze.py <points.csv> <apple_dir> <osm_all.json> <overture_jp.parquet> --en-targets <out.jsonl>

The second form lists the Apple food POIs within 500 m of a point that no open-data POI matches
(name in Japanese, within 80 m), so that only those need an English-name lookup (apple_names_en.swift).

Outputs small CSV summaries into out_dir (no raw data):
  counts.csv      food & drink POIs within 500 m per point and source
  recall.csv      share of Apple food POIs (500 m) found in each source (name match within 80 m)
  recall_by_category.csv  the same, pooled over points, per Apple category
  inference.csv   share of Apple food POIs whose open-data match is the nearest / in the 3 (5) nearest
                  candidates within 50 m, from the POI position and from a position 15 m away
  names.csv       Japanese-name share and how often restaurants carry a specific cuisine (not just "japanese"), per source
  staleness.csv   closed markers and "not in Apple" share per source
Also writes match_samples.tsv (shop names, for eyeballing match quality) to out_dir.
Keep out_dir outside the repository for that file: it holds Apple map data, which may not be stored.
"""
import csv
import glob
import json
import math
import os
import random
import re
import sys
import unicodedata
import zlib
from collections import defaultdict

import duckdb

RADIUS = 500.0
FETCH_RADIUS = 650.0
MATCH_DIST = 80.0
INFER_DIST = 50.0
SIM_THRESHOLD = 0.5
JITTER_M = 15.0
ROMAJI_MIN_PART = 6
LATIN_MIN_PART = 4
ROMAJI_MIN_DICE = 0.7

APPLE_FOOD = {
    "MKPOICategoryRestaurant", "MKPOICategoryCafe", "MKPOICategoryBakery", "MKPOICategoryNightlife",
    "MKPOICategoryBrewery", "MKPOICategoryWinery", "MKPOICategoryDistillery",
}
APPLE_MARKET = {"MKPOICategoryFoodMarket"}

OSM_FOOD_AMENITY = {"restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court", "biergarten"}
OSM_FOOD_SHOP = {"bakery", "pastry", "confectionery", "coffee", "tea", "deli", "chocolate"}
OSM_LIQUOR_SHOP = {"alcohol", "wine", "beverages"}
OSM_MARKET_SHOP = {"convenience", "supermarket", "butcher", "seafood", "cheese"}
OSM_NAME_KEYS = [
    "name", "name:ja", "name:en", "name:ja-Latn", "name:ja_rm", "name:ja-Hira", "name:ja_kana",
    "alt_name", "official_name", "short_name", "brand", "brand:ja", "brand:en",
]
LIFECYCLE_RE = re.compile(r"^(disused|was|abandoned|closed|demolished|removed|razed):(amenity|shop)$")

# Places that contain shops (malls, stations, hotels, ...). A shop name often contains the
# building's name ("鎌倉パスタ 金沢フォーラス店"), so these are never used as a match.
OSM_CONTAINER_SHOP = {"mall", "department_store", "supermarket"}
OSM_CONTAINER_AMENITY = {
    "parking", "parking_entrance", "bicycle_parking", "motorcycle_parking", "bicycle_rental", "theatre",
    "cinema", "arts_centre", "marketplace", "bus_station", "place_of_worship", "townhall", "community_centre",
    "school", "university", "college", "hospital", "clinic", "bank", "post_office", "toilets",
    "conference_centre", "events_venue", "food_court",
}
OVERTURE_CONTAINER = {
    "shopping_mall", "shopping_center", "department_store", "hotel", "motel", "hostel", "resort",
    "self_storage_facility", "train_station", "railway_station", "bus_station", "airport", "parking",
    "mountain", "hospital", "theatre_venue", "party_and_event_planning", "event_venue", "convention_center",
    "office_building", "building", "college_university", "school", "supermarket", "food_court",
}

OVERTURE_LIQUOR = {"liquor_store", "beer_wine_spirits_store"}
# Broad restaurant types that say little about what is served (e.g. "japanese" covers ramen to kaiseki).
OSM_BROAD_CUISINE = {"japanese", "regional", "asian", "western", "international"}
OVERTURE_BROAD_RESTAURANT = {
    None, "restaurant", "food_and_drink", "casual_eatery", "japanese_restaurant", "asian_restaurant",
}
OVERTURE_FOOD_EXCLUDE = {"internet_cafe"}

CJK_RE = re.compile(r"[぀-ヿ㐀-鿿豈-﫿]")
IDEOGRAPH_RE = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return the distance in meters between two WGS84 points."""
    r = 6_371_000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def offset(lat: float, lon: float, dx: float, dy: float) -> tuple[float, float]:
    """Offset a coordinate by meters east (dx) and north (dy)."""
    return lat + dy / 110_540.0, lon + dx / (111_320.0 * math.cos(math.radians(lat)))


def normalize(name: str) -> str:
    """Normalize a shop name for comparison (NFKC, lower case, katakana, no spaces or symbols)."""
    s = unicodedata.normalize("NFKC", name or "").lower()
    s = "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in s)
    return "".join(c for c in s if c.isalnum() or CJK_RE.match(c) or c == "ー")


KANA_ROMAJI = dict(zip(
    "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"
    "ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォヴ",
    "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho "
    "ma mi mu me mo ya yu yo ra ri ru re ro wa o n ga gi gu ge go za ji zu ze zo da ji zu de do "
    "ba bi bu be bo pa pi pu pe po a i u e o vu".split(),
))
SMALL_Y = {"ャ": "a", "ュ": "u", "ョ": "o"}
# "三ッ石" and "三ツ石" are the same name; folded only when comparing (romanizing needs the small kana).
SMALL_KANA_FOLD = str.maketrans("ァィゥェォッャュョヮヵヶ", "アイウエオツヤユヨワカケ")
LATIN_RE = re.compile(r"[a-z]")
KANA_RE = re.compile(r"[゠-ヿ]")


def to_romaji(s: str) -> str:
    """Romanize katakana in s (rough Hepburn; long-vowel marks dropped), leaving other characters."""
    out: list[str] = []
    double = False
    for c in s:
        if c == "ッ":
            double = True
            continue
        if c == "ー":
            continue
        if c in SMALL_Y and out and len(out[-1]) >= 2 and out[-1].endswith("i"):
            prev = out.pop()
            out.append((prev[:-1] if prev[:-1] in ("sh", "ch", "j") else prev[:-1] + "y") + SMALL_Y[c])
            continue
        r = KANA_ROMAJI.get(c, c)
        if double and r and r[0].isalpha():
            r = r[0] + r
        double = False
        out.append(r)
    return "".join(out)


BRACKETS_RE = re.compile(r"[（(\[【「].*?[)）\]】」]")
BRANCH_TOKEN_RE = re.compile(r"(店|店舗|号店|館)$")


def name_variants(raw_names: list[str]) -> list[str]:
    """Normalize names and add variants without brackets or a trailing branch token ("金沢駅前店")."""
    out: list[str] = []
    for raw in raw_names:
        if not raw:
            continue
        cands = [raw]
        plain = BRACKETS_RE.sub(" ", raw)
        cands.append(plain)
        tokens = plain.split()
        if len(tokens) >= 2 and BRANCH_TOKEN_RE.search(tokens[-1]) and len(normalize(" ".join(tokens[:-1]))) >= 3:
            cands.append(" ".join(tokens[:-1]))
        for c in cands:
            n = normalize(c)
            if len(n) >= 2 and n not in out:
                out.append(n)
    return out


def bigrams(s: str) -> set[str]:
    """Return the set of character bigrams of s (or the string itself if shorter)."""
    return {s[i:i + 2] for i in range(len(s) - 1)} if len(s) > 1 else {s}


def dice(a: str, b: str) -> float:
    """Bigram Dice coefficient."""
    if not a or not b:
        return 0.0
    ba, bb = bigrams(a), bigrams(b)
    return 2 * len(ba & bb) / (len(ba) + len(bb))


def longest_common_substring(a: str, b: str) -> str:
    """Return the longest common substring of a and b."""
    best_len, best_end = 0, 0
    prev = [0] * (len(b) + 1)
    for i in range(1, len(a) + 1):
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1] + 1
                if cur[j] > best_len:
                    best_len, best_end = cur[j], i
        prev = cur
    return a[best_end - best_len:best_end]


def core_similarity(a: str, b: str, min_part: int = 3, fallback: bool = True) -> float:
    """Score two names written in the same script (see similarity).

    min_part is the shortest shared part that counts as evidence (containment or a removed common part).
    Without fallback, names that share no such part score 0 instead of their bigram overlap.
    """
    if not a or not b:
        return 0.0
    a, b = a.translate(SMALL_KANA_FOLD), b.translate(SMALL_KANA_FOLD)
    short, long_ = (a, b) if len(a) <= len(b) else (b, a)
    if short in long_ and (len(short) >= min_part or (len(short) >= 2 and CJK_RE.search(short))):
        return 1.0
    ra, rb, removed = a, b, False
    for _ in range(3):
        common = longest_common_substring(ra, rb)
        if len(common) < min_part:
            break
        ra, rb, removed = ra.replace(common, "", 1), rb.replace(common, "", 1), True
        rs, rl = (ra, rb) if len(ra) <= len(rb) else (rb, ra)
        if not rs or (len(rs) >= 2 and rs in rl):
            return 1.0
    if not removed:
        return dice(a, b) if fallback else 0.0
    # Tiny kana/Latin leftovers are spelling variants; a leftover kanji is usually the shop's own name
    # ("恵比寿 将" and "恵比寿東" share only the place name).
    if min(len(ra), len(rb)) <= 1 and max(len(ra), len(rb)) <= 2 and not IDEOGRAPH_RE.search(ra + rb):
        return 1.0
    rs, rl = (ra, rb) if len(ra) <= len(rb) else (rb, ra)
    if len(rs) >= 2 and rs in rl:
        return 1.0
    return dice(ra, rb)


def similarity(a: str, b: str) -> float:
    """Score two normalized names.

    1.0 when one name contains the other. Otherwise, long shared parts (often a branch or
    building name such as "金沢駅前店") are removed and the remainders are compared, so that two
    different shops in the same building do not look alike. When one name is Latin and the
    other has kana, the kana is romanized and compared the same way, but only shared parts of
    ROMAJI_MIN_PART letters or more count (a short romanized word such as "ebisu" is often a place name).
    Two Latin-only names need a shared part of LATIN_MIN_PART letters ("bar" or "uda" alone is not enough).
    """
    min_part = LATIN_MIN_PART if a.isascii() and b.isascii() else 3
    score = core_similarity(a, b, min_part)
    if (LATIN_RE.search(a) and KANA_RE.search(b)) or (LATIN_RE.search(b) and KANA_RE.search(a)):
        ra, rb = to_romaji(a), to_romaji(b)
        # Plain bigram overlap only for names of similar length ("harumonia" / "harmonia"), and only
        # when it is high: romanized spellings share many bigrams by chance.
        similar_length = min(len(ra), len(rb)) >= 0.7 * max(len(ra), len(rb))
        romaji_score = core_similarity(ra, rb, ROMAJI_MIN_PART, fallback=similar_length)
        if romaji_score >= ROMAJI_MIN_DICE:
            score = max(score, romaji_score)
    return score


def best_similarity(names_a: list[str], names_b: list[str]) -> float:
    """Return the best similarity over every pair of name variants."""
    best = 0.0
    for x in names_a:
        for y in names_b:
            best = max(best, similarity(x, y))
            if best >= 1.0:
                return best
    return best


def load_points(path: str) -> list[dict]:
    """Load the study points."""
    with open(path, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["lat"], r["lon"] = float(r["lat"]), float(r["lon"])
    return rows


def load_apple(apple_dir: str, points: list[dict], en_dir: str | None) -> dict[str, list[dict]]:
    """Load harvested Apple POIs per point, de-duplicated by identifier."""
    out = {}
    en_names = {}
    if en_dir:
        for path in glob.glob(os.path.join(en_dir, "*.jsonl")):
            with open(path, encoding="utf-8") as f:
                for line in f:
                    rec = json.loads(line)
                    en_names[rec["id"]] = rec.get("name_en", "")
    for p in points:
        items = {}
        # A point may have several harvest runs (e.g. point.jsonl and point_run1.jsonl); take the union.
        for path in sorted(glob.glob(os.path.join(apple_dir, f"{p['point']}*.jsonl"))):
            with open(path, encoding="utf-8") as f:
                for line in f:
                    rec = json.loads(line)
                    items.setdefault(rec["id"], rec)
        rows = []
        for rec in items.values():
            d = haversine(p["lat"], p["lon"], rec["lat"], rec["lon"])
            if d > FETCH_RADIUS:
                continue
            group = "food" if rec["category"] in APPLE_FOOD else "market" if rec["category"] in APPLE_MARKET else "other"
            raw = [rec["name"]] + ([en_names[rec["id"]]] if en_names.get(rec["id"]) else [])
            rows.append({
                "id": rec["id"], "name": rec["name"], "names": name_variants(raw),
                "group": group, "category": rec["category"], "lat": rec["lat"], "lon": rec["lon"], "dist": d,
            })
        out[p["point"]] = rows
    return out


def osm_group(tags: dict) -> str:
    """Classify an OSM object into food / liquor / market / closed / other."""
    if any(LIFECYCLE_RE.match(k) for k in tags):
        if not ("amenity" in tags or "shop" in tags):
            return "closed"
    a, s = tags.get("amenity"), tags.get("shop")
    if a in OSM_FOOD_AMENITY or s in OSM_FOOD_SHOP:
        return "food"
    if s in OSM_LIQUOR_SHOP:
        return "liquor"
    if s in OSM_MARKET_SHOP:
        return "market"
    return "other"


def load_osm(path: str, points: list[dict]) -> dict[str, list[dict]]:
    """Load OSM objects per point (within the fetch radius)."""
    with open(path, encoding="utf-8") as f:
        elements = json.load(f)["elements"]
    out = {p["point"]: [] for p in points}
    for e in elements:
        lat = e.get("lat", e.get("center", {}).get("lat"))
        lon = e.get("lon", e.get("center", {}).get("lon"))
        if lat is None:
            continue
        tags = e.get("tags", {})
        raw = [tags[k] for k in OSM_NAME_KEYS if tags.get(k)]
        if tags.get("name") and tags.get("branch"):
            raw.append(tags["name"] + tags["branch"])
        for p in points:
            d = haversine(p["lat"], p["lon"], lat, lon)
            if d <= FETCH_RADIUS:
                out[p["point"]].append({
                    "id": f"{e['type']}/{e['id']}", "name": tags.get("name", ""),
                    "names": name_variants(raw), "group": osm_group(tags),
                    "category": tags.get("amenity") or tags.get("shop") or "", "lat": lat, "lon": lon, "dist": d,
                    "timestamp": e.get("timestamp", ""), "check_date": tags.get("check_date", ""),
                    "has_ja": bool(CJK_RE.search(tags.get("name", "") + tags.get("name:ja", ""))),
                    "has_en": bool(tags.get("name:en")),
                    "matchable": bool(tags.get("amenity") or tags.get("shop") or tags.get("craft"))
                    and tags.get("shop") not in OSM_CONTAINER_SHOP
                    and tags.get("amenity") not in OSM_CONTAINER_AMENITY,
                    "is_restaurant": tags.get("amenity") == "restaurant",
                    "has_detail": bool(set((tags.get("cuisine") or "").split(";")) - OSM_BROAD_CUISINE - {""}),
                })
    return out


def load_overture(path: str, points: list[dict]) -> dict[str, list[dict]]:
    """Load Overture places per point (within the fetch radius)."""
    con = duckdb.connect()
    out = {}
    for p in points:
        dlat = FETCH_RADIUS / 110_540.0
        dlon = FETCH_RADIUS / (111_320.0 * math.cos(math.radians(p["lat"])))
        rows = con.execute(
            f"""
            SELECT id, names.primary, map_values(names.common), brand.names.primary, basic_category,
                   taxonomy.primary, taxonomy.hierarchy, operating_status, confidence,
                   list_transform(sources, lambda s: s.dataset), list_transform(sources, lambda s: s.update_time),
                   lat, lon
            FROM read_parquet('{path}')
            WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
            """,
            [p["lat"] - dlat, p["lat"] + dlat, p["lon"] - dlon, p["lon"] + dlon],
        ).fetchall()
        items = []
        for (oid, primary, common, brand, basic, tprimary, hier, status, conf, datasets, updates, lat, lon) in rows:
            d = haversine(p["lat"], p["lon"], lat, lon)
            if d > FETCH_RADIUS:
                continue
            hier = hier or []
            if tprimary in OVERTURE_LIQUOR:
                group = "liquor"
            elif hier and hier[0] == "food_and_drink" and tprimary not in OVERTURE_FOOD_EXCLUDE:
                group = "food"
            elif basic in ("food_and_beverage_store", "convenience_store"):
                group = "market"
            else:
                group = "other"
            raw = [n for n in [primary, brand] + list(common or []) if n]
            items.append({
                "id": oid, "name": primary or "", "names": name_variants(raw), "group": group,
                "category": tprimary or basic or "", "lat": lat, "lon": lon, "dist": d,
                "status": status or "", "confidence": conf or 0.0, "datasets": sorted(set(datasets or [])),
                "updates": [u for u in (updates or []) if u], "has_ja": bool(CJK_RE.search(primary or "")),
                "matchable": tprimary not in OVERTURE_CONTAINER and basic not in OVERTURE_CONTAINER,
                "is_restaurant": basic == "restaurant" or (tprimary or "").endswith("_restaurant"),
                "has_detail": tprimary not in OVERTURE_BROAD_RESTAURANT,
            })
        out[p["point"]] = items
    return out


def find_match(apple: dict, items: list[dict], max_dist: float) -> tuple[dict | None, float, float, dict | None]:
    """Return (match or None, similarity, distance, best candidate even below the threshold) within max_dist."""
    best, best_sim, best_d = None, 0.0, 0.0
    for it in items:
        if not it.get("matchable", True):
            continue
        d = haversine(apple["lat"], apple["lon"], it["lat"], it["lon"])
        if d > max_dist:
            continue
        sim = best_similarity(apple["names"], it["names"])
        if sim > best_sim or (sim == best_sim and best is not None and d < best_d):
            best, best_sim, best_d = it, sim, d
    if best_sim >= SIM_THRESHOLD:
        return best, best_sim, best_d, best
    return None, best_sim, best_d, best


def top3_hit(lat: float, lon: float, apple: dict, items: list[dict]) -> tuple[bool, bool, int, bool]:
    """Check whether the nearest 1 / 3 (and 5) candidates within INFER_DIST include a name match of apple.

    Returns (top1, top3, number of candidates within INFER_DIST, top5).
    """
    cands = sorted(
        ((haversine(lat, lon, it["lat"], it["lon"]), it) for it in items), key=lambda x: x[0]
    )
    cands = [it for d, it in cands if d <= INFER_DIST]
    hits = [best_similarity(apple["names"], it["names"]) >= SIM_THRESHOLD for it in cands[:5]]
    return bool(hits and hits[0]), any(hits[:3]), len(cands), any(hits)


def jittered(apple: dict) -> tuple[float, float]:
    """Move an Apple POI by JITTER_M in a direction fixed per POI (same for every source)."""
    ang = random.Random(zlib.crc32(apple["id"].encode())).uniform(0, 2 * math.pi)
    return offset(apple["lat"], apple["lon"], JITTER_M * math.cos(ang), JITTER_M * math.sin(ang))


def pct(n: int, d: int) -> str:
    """Format n/d as a percentage string."""
    return f"{100.0 * n / d:.0f}" if d else ""


def write_en_targets(points: list[dict], apple: dict, osm: dict, ov: dict, out_path: str) -> None:
    """Write Apple food POIs (within 500 m) that have no Japanese-name match in OSM or Overture."""
    n = 0
    with open(out_path, "w", encoding="utf-8") as f:
        for p in points:
            pool = osm[p["point"]] + ov[p["point"]]
            for a in apple[p["point"]]:
                if a["group"] != "food" or a["dist"] > RADIUS:
                    continue
                if find_match(a, pool, MATCH_DIST)[0] is None:
                    f.write(json.dumps({"id": a["id"], "dist_from_point": 0.0}) + "\n")
                    n += 1
    print(f"en targets: {n}")


def main() -> None:
    """Run every comparison and write summaries."""
    if sys.argv[5] == "--en-targets":
        points = load_points(sys.argv[1])
        write_en_targets(points, load_apple(sys.argv[2], points, None), load_osm(sys.argv[3], points),
                         load_overture(sys.argv[4], points), sys.argv[6])
        return
    points_csv, apple_dir, osm_path, ov_path, out_dir = sys.argv[1:6]
    en_dir = sys.argv[6] if len(sys.argv) > 6 else None
    os.makedirs(out_dir, exist_ok=True)
    points = load_points(points_csv)
    apple = load_apple(apple_dir, points, en_dir)
    osm = load_osm(osm_path, points)
    ov = load_overture(ov_path, points)
    sources = {
        "osm": osm,
        "overture": ov,
        "overture_c05": {k: [x for x in v if x["confidence"] >= 0.5] for k, v in ov.items()},
        "overture_fsq": {k: [x for x in v if "Foursquare" in x["datasets"]] for k, v in ov.items()},
        "overture_meta": {k: [x for x in v if "meta" in x["datasets"]] for k, v in ov.items()},
    }
    sources["osm+overture"] = {k: osm[k] + ov[k] for k in osm}

    counts, recall, infer, names, stale, samples = [], [], [], [], [], []
    pooled_recall = defaultdict(lambda: [0, 0, 0])
    by_category = defaultdict(lambda: [0, 0])
    pooled_infer = defaultdict(lambda: [0, 0, 0, 0, 0, 0, 0, 0, 0])
    for p in points:
        name = p["point"]
        a_food = [x for x in apple[name] if x["group"] == "food" and x["dist"] <= RADIUS]
        a_market = [x for x in apple[name] if x["group"] == "market" and x["dist"] <= RADIUS]
        counts.append({"point": name, "source": "apple", "food": len(a_food), "liquor": "", "market": len(a_market),
                       "closed_marked": ""})
        for sname in ["osm", "overture", "overture_c05", "overture_fsq", "overture_meta"]:
            items = [x for x in sources[sname][name] if x["dist"] <= RADIUS]
            closed = (sum(1 for x in items if x["group"] == "closed") if sname == "osm"
                      else sum(1 for x in items if x["status"] in ("permanently_closed", "temporarily_closed")))
            counts.append({
                "point": name, "source": sname,
                "food": sum(1 for x in items if x["group"] == "food"),
                "liquor": sum(1 for x in items if x["group"] == "liquor"),
                "market": sum(1 for x in items if x["group"] == "market"),
                "closed_marked": closed,
            })
            food_items = [x for x in items if x["group"] == "food"]
            names.append({
                "point": name, "source": sname, "food": len(food_items),
                "ja_name_pct": pct(sum(1 for x in food_items if x["has_ja"]), len(food_items)),
                "en_name_pct": pct(sum(1 for x in food_items if x.get("has_en")), len(food_items)) if sname == "osm" else "",
                "restaurants": sum(1 for x in food_items if x["is_restaurant"]),
                "restaurant_with_specific_cuisine_pct": pct(sum(1 for x in food_items if x["is_restaurant"] and x["has_detail"]),
                                                   sum(1 for x in food_items if x["is_restaurant"])),
            })

        for sname, smap in sources.items():
            all_items = smap[name]
            food_items = [x for x in all_items if x["group"] == "food"]
            m_any = m_food = 0
            for a in a_food:
                hit, sim, d, cand = find_match(a, all_items, MATCH_DIST)
                cat = a["category"].replace("MKPOICategory", "")
                by_category[(sname, cat)][0] += 1
                by_category[(sname, cat)][1] += hit is not None
                if hit:
                    m_any += 1
                    if hit["group"] == "food":
                        m_food += 1
                if sname in ("osm", "overture"):
                    samples.append([name, sname, a["name"], "1" if hit else "0", cand["name"] if cand else "",
                                    f"{sim:.2f}", f"{d:.0f}", cand["category"] if cand else ""])
            pr = pooled_recall[sname]
            pr[0] += len(a_food)
            pr[1] += m_any
            pr[2] += m_food
            recall.append({"point": name, "source": sname, "apple_food": len(a_food),
                           "matched_any_category": m_any, "recall_any_pct": pct(m_any, len(a_food)),
                           "matched_as_food": m_food, "recall_food_pct": pct(m_food, len(a_food))})

            exact1 = exact3 = jit1 = jit3 = jit5 = none_in_50 = present = jit3_present = 0
            for a in a_food:
                is_present = find_match(a, food_items, MATCH_DIST)[0] is not None
                present += is_present
                t1, t3, n, _ = top3_hit(a["lat"], a["lon"], a, food_items)
                exact1 += t1
                exact3 += t3
                jlat, jlon = jittered(a)
                t1j, t3j, nj, t5j = top3_hit(jlat, jlon, a, food_items)
                jit1 += t1j
                jit3 += t3j
                jit5 += t5j
                jit3_present += t3j and is_present
                none_in_50 += nj == 0
            pi = pooled_infer[sname]
            for i, v in enumerate([len(a_food), exact1, exact3, jit1, jit3, none_in_50, present, jit3_present, jit5]):
                pi[i] += v
            infer.append({"point": name, "source": sname, "apple_food": len(a_food),
                          "top1_exact_pct": pct(exact1, len(a_food)), "top3_exact_pct": pct(exact3, len(a_food)),
                          "top1_jitter15_pct": pct(jit1, len(a_food)), "top3_jitter15_pct": pct(jit3, len(a_food)),
                          "top5_jitter15_pct": pct(jit5, len(a_food)),
                          "no_candidate_jitter15_pct": pct(none_in_50, len(a_food)),
                          "present_as_food": present, "top3_jitter15_if_present_pct": pct(jit3_present, present)})

        # Apple itself as a reference for how crowded 50 m is (with a 15 m jitter).
        a_all_food = [x for x in apple[name] if x["group"] == "food"]
        j1 = j3 = j5 = 0
        for a in a_food:
            jlat, jlon = jittered(a)
            t1, t3, _, t5 = top3_hit(jlat, jlon, a, a_all_food)
            j1 += t1
            j3 += t3
            j5 += t5
        pi = pooled_infer["apple_self"]
        pi[0] += len(a_food)
        pi[3] += j1
        pi[4] += j3
        pi[8] += j5
        infer.append({"point": name, "source": "apple_self", "apple_food": len(a_food), "top1_exact_pct": "",
                      "top3_exact_pct": "", "top1_jitter15_pct": pct(j1, len(a_food)),
                      "top3_jitter15_pct": pct(j3, len(a_food)), "top5_jitter15_pct": pct(j5, len(a_food)),
                      "no_candidate_jitter15_pct": "",
                      "present_as_food": len(a_food), "top3_jitter15_if_present_pct": pct(j3, len(a_food))})

        # Open-data food POIs that Apple does not have (any Apple category): stale or Apple gaps.
        apple_all = apple[name]
        for sname in ["osm", "overture", "overture_fsq"]:
            items = [x for x in sources[sname][name] if x["dist"] <= RADIUS and x["group"] == "food"]
            not_in_apple = 0
            for it in items:
                probe = {"lat": it["lat"], "lon": it["lon"], "names": it["names"]}
                hit, _, _, _ = find_match(probe, apple_all, MATCH_DIST)
                not_in_apple += hit is None
            row = {"point": name, "source": sname, "food": len(items), "not_in_apple": not_in_apple,
                   "not_in_apple_pct": pct(not_in_apple, len(items))}
            if sname == "osm":
                years = [x["timestamp"][:4] for x in items if x["timestamp"]]
                row["last_edit_before_2022_pct"] = pct(sum(1 for y in years if y < "2022"), len(years))
            # Overture's source update_time is the release date for every Japanese record, so it says nothing.
            stale.append(row)

    for sname, (n, m_any, m_food) in pooled_recall.items():
        recall.append({"point": "all", "source": sname, "apple_food": n, "matched_any_category": m_any,
                       "recall_any_pct": pct(m_any, n), "matched_as_food": m_food, "recall_food_pct": pct(m_food, n)})
    for sname, (n, e1, e3, j1, j3, n0, pres, j3p, j5) in pooled_infer.items():
        infer.append({"point": "all", "source": sname, "apple_food": n,
                      "top1_exact_pct": pct(e1, n) if sname != "apple_self" else "",
                      "top3_exact_pct": pct(e3, n) if sname != "apple_self" else "",
                      "top1_jitter15_pct": pct(j1, n), "top3_jitter15_pct": pct(j3, n),
                      "top5_jitter15_pct": pct(j5, n),
                      "no_candidate_jitter15_pct": pct(n0, n) if sname != "apple_self" else "",
                      "present_as_food": pres if sname != "apple_self" else n,
                      "top3_jitter15_if_present_pct": pct(j3p, pres) if sname != "apple_self" else pct(j3, n)})

    def write(fname: str, rows: list[dict]) -> None:
        keys = []
        for r in rows:
            keys += [k for k in r if k not in keys]
        with open(os.path.join(out_dir, fname), "w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=keys)
            w.writeheader()
            w.writerows(rows)

    write("recall_by_category.csv", [
        {"source": k[0], "apple_category": k[1], "apple_food": v[0], "matched_any_category": v[1],
         "recall_any_pct": pct(v[1], v[0])}
        for k, v in sorted(by_category.items())
    ])
    write("counts.csv", counts)
    write("recall.csv", recall)
    write("inference.csv", infer)
    write("names.csv", names)
    write("staleness.csv", stale)
    with open(os.path.join(out_dir, "match_samples.tsv"), "w", encoding="utf-8") as f:
        f.write("point\tsource\tapple_name\tmatched\tbest_candidate\tsimilarity\tdistance_m\tcandidate_category\n")
        for s in samples:
            f.write("\t".join(s) + "\n")


if __name__ == "__main__":
    main()
