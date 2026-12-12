"""Pick chain-store addresses (from chains' official store pages, via Overture's AllThePlaces source) as a geocoding test set.

Usage: python make_sample.py <overture_jp.parquet> <out.csv> [n]
The reference position is the chain's own coordinate as published on its store page.
"""
import csv
import re
import sys

import duckdb

PREFS = ["北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県",
         "東京都", "神奈川県", "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県",
         "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県",
         "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"]


def full_address(freeform: str, locality: str | None, region: str | None) -> str:
    """Build a full address string: prefecture + city + rest, as a store page would show it."""
    a = (freeform or "").strip()
    if any(a.startswith(p) for p in PREFS):
        return a
    pref = ""
    if region and region.startswith("JP-"):
        pref = PREFS[int(region[3:]) - 1]
    city = locality or ""
    if city and a.startswith(city):
        city = ""
    return f"{pref}{city}{a}"


def main(src: str, out: str, n: int = 120) -> None:
    """Sample one store per brand-and-prefecture bucket, spread over brands."""
    con = duckdb.connect()
    rows = con.execute(
        f"""
        SELECT id, names.primary AS name, brand.names.primary AS brand,
               addresses[1].freeform AS ff, addresses[1].locality AS loc, addresses[1].region AS reg,
               websites[1] AS url, lat, lon
        FROM read_parquet('{src}')
        WHERE sources[1].dataset = 'AllThePlaces' AND taxonomy.hierarchy[1] = 'food_and_drink'
          AND addresses[1].freeform IS NOT NULL
          AND NOT regexp_matches(addresses[1].freeform, '[\\x{{AC00}}-\\x{{D7AF}}]')
          AND regexp_matches(addresses[1].freeform, '[0-9０-９]')
        ORDER BY hash(id)
        """
    ).fetchall()
    picked, seen_brand = [], {}
    for r in rows:
        addr = full_address(r[3], r[4], r[5])
        if not any(addr.startswith(p) for p in PREFS):
            continue
        b = r[2] or r[1]
        if seen_brand.get(b, 0) >= 4:
            continue
        seen_brand[b] = seen_brand.get(b, 0) + 1
        picked.append({"id": r[0], "name": r[1], "brand": b, "address": addr, "url": r[6], "lat": r[7], "lon": r[8]})
        if len(picked) >= n:
            break
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(picked[0].keys()))
        w.writeheader()
        w.writerows(picked)
    print(len(picked), "brands", len(seen_brand))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 120)
