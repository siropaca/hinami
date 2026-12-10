"""Use food business permit lists as a ruler: what share of permitted restaurants are in Overture / OSM.

Usage:
  permit_ruler.py <repo_spike_dir> <overture_parquet> <osm_all_json> <work_dir> <out_dir>

Two kinds of rulers:
  A. MHLW ifas open data (opt-in subset, has lat/lon): permits within 500 m of the 5 study points.
  B. Full prefecture lists without coordinates (Nagano pref, Tokyo Tama): permits in a town / district,
     matched by name (or phone) to places within a radius of a station.
"""
import csv
import json
import math
import os
import random
import re
import sys
import unicodedata
from collections import Counter, defaultdict

import os as _os
sys.path.insert(0, _os.environ["SPIKE_DIR"])
overture_path = osm_path = work = out_dir = ""
import analyze as A  # noqa: E402  (matching helpers of the previous study)
import duckdb  # noqa: E402

LEGAL_RE = re.compile(r"(株式会社|有限会社|合同会社|合資会社|合名会社|一般社団法人|一般財団法人|公益社団法人|"
                      r"公益財団法人|社会福祉法人|医療法人|特定非営利活動法人|\(株\)|（株）|\(有\)|（有）|㈱|㈲|"
                      r"\(同\)|（同）|\(一財\)|（一財）|\(一社\)|（一社）)")
# Permits that are not a place a person would record as "the shop" (stalls, events, canteens, halls, ...).
NON_SHOP_RE = re.compile(r"(露店|屋台|臨時|イベント|催事|仮設|祭|会館|病院|医院|学校|大学|保育|幼稚園|給食|"
                         r"社員食堂|寮|施設|ホーム|センター|公社|信用金庫|銀行|組合|協会|事業所|工場|"
                         r"キッチンカー|移動販売|自動車|売店|厨房|婦人科|クリニック)")
NON_SHOP_FORM_RE = re.compile(r"(自動車|露店|臨時|仮設|移動|イベント|集団給食|自動販売機)")
PHONE_RE = re.compile(r"\D")
AREA_WORDS = ["恵比寿", "エビス", "ebisu", "西荻窪", "西荻", "nishiogikubo", "金沢", "kanazawa", "たまプラーザ",
              "タマプラーザ", "tamaplaza", "小布施", "オブセ", "obuse", "吉祥寺", "kichijoji", "アトレ", "コピス"]
AREA_RE = re.compile("|".join(re.escape(w.lower()) for w in sorted(AREA_WORDS, key=len, reverse=True)))
SUFFIX_RE = re.compile(r"(駅?(東口|西口|南口|北口|中央口|駅前|駅|本)?店|store|shop)$")
GENERIC = {"bar", "cafe", "カフエ", "バー", "居酒屋", "ラーメン", "食堂", "寿司", "スシ", "鮨", "焼肉", "ソバ", "蕎麦",
           "ウドン", "喫茶", "スナツク", "ビル", "kitchen", "dining", "restaurant", "レストラン", "酒場", "テラス"}


def clean_name(raw: str) -> str:
    """Drop legal-entity words that appear in permit names but not in map names."""
    s = unicodedata.normalize("NFKC", raw or "")
    s = LEGAL_RE.sub(" ", unicodedata.normalize("NFKC", s))
    s = re.sub(r"\((株|有|同)\)", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def norm_phone(p: str) -> str:
    d = PHONE_RE.sub("", unicodedata.normalize("NFKC", p or ""))
    if d.startswith("81"):
        d = "0" + d[2:]
    return d if len(d) >= 10 else ""


def load_overture_area(overture_path: str, lat: float, lon: float, radius: float) -> list[dict]:
    con = duckdb.connect()
    dlat = radius / 110_540.0
    dlon = radius / (111_320.0 * math.cos(math.radians(lat)))
    rows = con.execute(
        f"""SELECT id, names.primary, map_values(names.common), brand.names.primary, basic_category,
                   taxonomy.primary, taxonomy.hierarchy, confidence, phones,
                   list_transform(sources, lambda s: s.dataset), lat, lon
            FROM read_parquet('{overture_path}')
            WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?""",
        [lat - dlat, lat + dlat, lon - dlon, lon + dlon]).fetchall()
    out = []
    for (oid, primary, common, brand, basic, tprimary, hier, conf, phones, ds, plat, plon) in rows:
        d = A.haversine(lat, lon, plat, plon)
        if d > radius:
            continue
        raw = [n for n in [primary, brand] + list(common or []) if n]
        hier = hier or []
        out.append({
            "id": oid, "name": primary or "", "names": A.name_variants(raw), "lat": plat, "lon": plon,
            "food": bool(hier and hier[0] == "food_and_drink"), "category": tprimary or basic or "",
            "phones": {norm_phone(p) for p in (phones or []) if norm_phone(p)}, "datasets": sorted(set(ds or [])),
            "matchable": tprimary not in A.OVERTURE_CONTAINER and basic not in A.OVERTURE_CONTAINER,
            "confidence": conf or 0.0,
        })
    return out


def load_osm_area(lat: float, lon: float, radius: float) -> list[dict]:
    with open(osm_path, encoding="utf-8") as f:
        elements = json.load(f)["elements"]
    out = []
    for e in elements:
        plat = e.get("lat", e.get("center", {}).get("lat"))
        plon = e.get("lon", e.get("center", {}).get("lon"))
        if plat is None or A.haversine(lat, lon, plat, plon) > radius:
            continue
        tags = e.get("tags", {})
        raw = [tags[k] for k in A.OSM_NAME_KEYS if tags.get(k)]
        if tags.get("name") and tags.get("branch"):
            raw.append(tags["name"] + tags["branch"])
        phones = {norm_phone(tags.get(k, "")) for k in ("phone", "contact:phone")} - {""}
        out.append({
            "id": f"{e['type']}/{e['id']}", "name": tags.get("name", ""), "names": A.name_variants(raw),
            "lat": plat, "lon": plon, "phones": phones,
            "matchable": bool(tags.get("amenity") or tags.get("shop") or tags.get("craft"))
            and tags.get("shop") not in A.OSM_CONTAINER_SHOP and tags.get("amenity") not in A.OSM_CONTAINER_AMENITY,
        })
    return out


def core(n: str) -> str:
    """Normalized name without area words and a trailing branch suffix ("恵比寿東口店")."""
    c = AREA_RE.sub("", n)
    for _ in range(2):
        c = SUFFIX_RE.sub("", c)
    return c


def strict_similarity(names_a: list[str], names_b: list[str], min_len: int) -> float:
    """Stricter name score: area words and branch suffixes removed, generic words never match.

    1.0 for equal cores, or containment when the shorter core has at least min_len characters
    (4 for Latin-only) and is at least 40% of the longer one. Otherwise the previous study's score
    only when it is high (>= 0.8), so that romanized and kana spellings still meet.
    """
    best = 0.0
    for x in names_a:
        for y in names_b:
            cx, cy = core(x), core(y)
            if len(cx) < 2 or len(cy) < 2 or cx in GENERIC or cy in GENERIC:
                continue
            if cx == cy:
                return 1.0
            short, long_ = (cx, cy) if len(cx) <= len(cy) else (cy, cx)
            need = 4 if short.isascii() else min_len
            if len(short) >= need and short in long_ and len(short) >= 0.4 * len(long_):
                return 1.0
            sim = A.similarity(cx, cy)
            if sim >= 0.8:
                best = max(best, sim)
    return best


def match(permit: dict, items: list[dict], max_dist: float | None) -> tuple[dict | None, str]:
    """Return (matched item, how) by name within max_dist (None = any distance in items), else by phone."""
    best, best_sim, best_d = None, 0.0, 1e9
    for it in items:
        if not it["matchable"]:
            continue
        d = A.haversine(permit["lat"], permit["lon"], it["lat"], it["lon"]) if max_dist is not None else 0.0
        if max_dist is not None and d > max_dist:
            continue
        sim = strict_similarity(permit["names"], it["names"], 2 if max_dist is not None else 3)
        if sim > best_sim or (sim == best_sim and d < best_d):
            best, best_sim, best_d = it, sim, d
    if best is not None and best_sim >= 0.8:
        return best, "name"
    if permit["phone"]:
        for it in items:
            if permit["phone"] in it.get("phones", ()):
                return it, "phone"
    return None, ""


def read_ifas(path: str) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ifas_shops(rows: list[dict]) -> list[dict]:
    """Fixed-location restaurants with coordinates, not closed, de-duplicated."""
    out, seen = [], set()
    for r in rows:
        if not r["営業の種類"].startswith("①") or r["廃業年月日"] or "廃業" in r["申請区分"]:
            continue
        if not (r["緯度"] and r["経度"]):
            continue
        name = clean_name(r["営業施設名称、屋号又は商号"])
        form = r["業態"] or ""
        if NON_SHOP_FORM_RE.search(form) or NON_SHOP_RE.search(name):
            continue
        key = (A.normalize(name), r["営業施設所在地"])
        if key in seen:
            continue
        seen.add(key)
        out.append({
            "name": name, "names": A.name_variants([name]), "form": form,
            "lat": float(r["緯度"]), "lon": float(r["経度"]), "phone": norm_phone(r["営業施設電話番号"]),
            "first": (r["初回許可年月日"] or r["許可年月日"] or "")[:4], "address": r["営業施設所在地"],
        })
    return out


def pct(n: int, d: int) -> str:
    return f"{100 * n / d:.0f}%" if d else "—"


def ruler_a(points: list[dict]) -> list[list]:
    files = {"ebisu": "13113", "nishiogikubo": "13115", "kanazawa": "17201", "tamaplaza": "14100", "obuse": "20000"}
    table = [["point", "permits_500m", "overture_name", "overture_name_or_phone", "osm_name_or_phone",
              "either", "overture_2021_23", "overture_2024_26", "n_2021_23", "n_2024_26"]]
    samples = []
    tot = Counter()
    for p in points:
        shops = [s for s in ifas_shops(read_ifas(os.path.join(work, "ifas", files[p["point"]] + ".csv")))
                 if A.haversine(p["lat"], p["lon"], s["lat"], s["lon"]) <= 500]
        ov = load_overture_area(p["lat"], p["lon"], 650)
        osm = load_osm_area(p["lat"], p["lon"], 650)
        c = Counter()
        for s in shops:
            m_ov, how_ov = match(s, ov, 100)
            m_osm, how_osm = match(s, osm, 100)
            c["n"] += 1
            c["ov_name"] += how_ov == "name"
            c["ov_any"] += m_ov is not None
            c["osm_any"] += m_osm is not None
            c["either"] += (m_ov is not None) or (m_osm is not None)
            old = s["first"] and s["first"] <= "2023"
            c["n_old" if old else "n_new"] += 1
            c["ov_old" if old else "ov_new"] += m_ov is not None
            samples.append([p["point"], s["name"], s["form"], s["first"], s["address"],
                            m_ov["name"] if m_ov else "", how_ov, m_osm["name"] if m_osm else "", how_osm])
        tot.update(c)
        table.append([p["point"], c["n"], pct(c["ov_name"], c["n"]), pct(c["ov_any"], c["n"]),
                      pct(c["osm_any"], c["n"]), pct(c["either"], c["n"]), pct(c["ov_old"], c["n_old"]),
                      pct(c["ov_new"], c["n_new"]), c["n_old"], c["n_new"]])
    c = tot
    table.append(["total", c["n"], pct(c["ov_name"], c["n"]), pct(c["ov_any"], c["n"]), pct(c["osm_any"], c["n"]),
                  pct(c["either"], c["n"]), pct(c["ov_old"], c["n_old"]), pct(c["ov_new"], c["n_new"]),
                  c["n_old"], c["n_new"]])
    with open(os.path.join(out_dir, "ruler_a_samples.tsv"), "w", encoding="utf-8") as f:
        f.write("point\tname\tform\tfirst_year\taddress\toverture\thow\tosm\thow\n")
        for row in samples:
            f.write("\t".join(str(x) for x in row) + "\n")
    return table


def ruler_b(name: str, permits: list[dict], center: tuple[float, float], radius: float) -> list:
    ov = load_overture_area(center[0], center[1], radius)
    c = Counter()
    rows = []
    for s in permits:
        m, how = match(s, ov, None)
        c["n"] += 1
        c["name"] += how == "name"
        c["any"] += m is not None
        rows.append([name, s["name"], s.get("kind", ""), s["first"], s["address"], m["name"] if m else "", how])
    with open(os.path.join(out_dir, f"ruler_b_{name}.tsv"), "w", encoding="utf-8") as f:
        f.write("area\tname\tkind\tfirst_year\taddress\toverture\thow\n")
        for row in rows:
            f.write("\t".join(str(x) for x in row) + "\n")
    return [name, c["n"], pct(c["name"], c["n"]), pct(c["any"], c["n"]), len([o for o in ov if o["food"]])]


def nagano_obuse() -> list[dict]:
    path = os.path.join(work, "nagano", "food_u8.csv")
    out, seen = [], set()
    with open(path, encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            if r["業種"] != "飲食店営業" or "小布施町" not in r["営業所所在地１"]:
                continue
            name = clean_name(r["営業施設名称１"] + " " + r["営業施設名称２"])
            addr = r["営業所所在地１"] + r["営業所所在地２"]
            if NON_SHOP_RE.search(name) or re.search(r"(公園|広場|会場|オアシス)", addr):
                continue
            key = A.normalize(name)
            if key in seen:
                continue
            seen.add(key)
            out.append({"name": name, "names": A.name_variants([name]), "phone": "", "first": r["許可年月日"][:4],
                        "address": addr, "kind": r["業種"], "lat": 0.0, "lon": 0.0})
    return out


def tokyo_kichijoji() -> list[dict]:
    path = os.path.join(work, "tokyo", "kyoka.csv")
    keep = {"飲食店営業(一般飲食店)", "飲食店営業(バー・キャバレー)", "飲食店営業(喫茶店)", "喫茶店営業",
            "菓子製造業(パン製造業)"}
    out, seen = [], set()
    with open(path, encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            if r["営業の種類"] not in keep:
                continue
            addr = r["営業所所在地"]
            if not re.search(r"武蔵野市吉祥寺(本町|南町)", addr):
                continue
            name = clean_name(r["屋号"])
            if not name or NON_SHOP_RE.search(name):
                continue
            key = A.normalize(name)
            if key in seen:
                continue
            seen.add(key)
            out.append({"name": name, "names": A.name_variants([name]), "phone": norm_phone(r["営業所電話番号"]),
                        "first": (r["初回許可日"] or "")[:4], "address": addr, "kind": r["営業の種類"],
                        "lat": 0.0, "lon": 0.0})
    return out


def main() -> None:
    os.makedirs(out_dir, exist_ok=True)
    points = A.load_points(os.path.join(spike_dir, "points.csv"))
    ta = ruler_a(points)
    with open(os.path.join(out_dir, "ruler_a.csv"), "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(ta)
    for row in ta:
        print("\t".join(str(x) for x in row))
    tb = [["area", "permits", "overture_name", "overture_name_or_phone", "overture_food_in_radius"]]
    tb.append(ruler_b("obuse_town", nagano_obuse(), (36.6992135, 138.3130351), 4000))
    tb.append(ruler_b("kichijoji", tokyo_kichijoji(), (35.70305, 139.57990), 1500))
    with open(os.path.join(out_dir, "ruler_b.csv"), "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(tb)
    for row in tb:
        print("\t".join(str(x) for x in row))


if __name__ == "__main__":
    main()
