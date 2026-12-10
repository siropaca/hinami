"""Count restaurant permits (① 飲食店営業) in every municipality file of the MHLW open data."""
import csv
import glob
import os
import sys
from collections import Counter

tot = Counter()
per = []
for path in sorted(glob.glob(os.path.join(sys.argv[1], "*.csv"))):
    code = os.path.basename(path)[:5]
    try:
        with open(path, encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
    except Exception as e:  # noqa: BLE001
        print("ERR", code, e)
        continue
    c = Counter()
    for r in rows:
        c["rows"] += 1
        if not r.get("営業の種類", "").startswith("①"):
            continue
        c["resto"] += 1
        if r.get("廃業年月日") or "廃業" in r.get("申請区分", ""):
            c["closed"] += 1
            continue
        form = r.get("業態") or ""
        if any(w in form for w in ("自動車", "露店", "臨時", "仮設", "移動", "集団給食")):
            c["nonshop"] += 1
            continue
        c["open_shop"] += 1
        if r.get("緯度") and r.get("経度"):
            c["open_shop_ll"] += 1
        if r.get("営業施設名称、屋号又は商号（フリガナ）"):
            c["kana"] += 1
        y = (r.get("初回許可年月日") or r.get("許可年月日") or "")[:4]
        c["old" if y and y < "2021" else "new"] += 1
    tot.update(c)
    pref = rows[0]["都道府県名"] if rows else ""
    city = rows[0]["市区町村名"] if rows else ""
    per.append((c["open_shop"], code, pref, city, c["rows"], c["resto"], c["open_shop_ll"], c["old"]))
per.sort(reverse=True)
print("files", len(per))
print("total", dict(tot))
print("top 15 (open_shop, code, pref, city, rows, resto, with_latlon, first_permit_before_2021):")
for p in per[:15]:
    print("  ", p)
print("bottom 10:")
for p in per[-10:]:
    print("  ", p)
