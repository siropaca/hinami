"""Render the per-point CSVs as markdown tables for building-data.md."""
import csv
import sys
from collections import defaultdict

work = sys.argv[1]
ORDER = ["ebisu", "dogenzaka", "shinjuku", "shinbashi", "nishiogikubo", "tamaplaza"]
LABEL = {"ebisu": "恵比寿", "dogenzaka": "道玄坂", "shinjuku": "新宿東口", "shinbashi": "新橋",
         "nishiogikubo": "西荻窪", "tamaplaza": "たまプラーザ"}
URBAN = ORDER[:4]


def rows(name):
    with open(f"{work}/out/{name}.csv", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def n(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def pc(a, b):
    return f"{100 * a / b:.0f}%" if b else "—"


def table(header, body):
    print("| " + " | ".join(header) + " |")
    print("| " + " | ".join(["---"] + ["---:"] * (len(header) - 1)) + " |")
    for r in body:
        print("| " + " | ".join(str(x) for x in r) + " |")
    print()


# Q1
q1 = defaultdict(dict)
for r in rows("q1_address"):
    q1[r["point"]][r["src"]] = r
body = []
tot = defaultdict(lambda: defaultdict(float))
for p in ORDER:
    d = q1[p]
    o, f, pm, os_, om = d["overture"], d["fsq"], d["permit"], d["osm"], d["overture+matches"]
    body.append([LABEL[p], int(n(o["shops"])), pc(n(o["building_name"]), n(o["shops"])), pc(n(o["floor_any"]), n(o["shops"])),
                 int(n(f["shops"])), pc(n(f["building_name"]), n(f["shops"])), pc(n(f["floor_any"]), n(f["shops"])),
                 pc(n(om["building_name"]), n(om["shops"])), pc(n(om["floor_any"]), n(om["shops"])),
                 int(n(pm["shops"])), pc(n(pm["building_name"]), n(pm["shops"])), pc(n(pm["floor_any"]), n(pm["shops"])),
                 int(n(os_["shops"])), pc(n(os_["floor_any"]), n(os_["shops"]))])
    if p in URBAN:
        for src, r in (("o", o), ("f", f), ("om", om), ("p", pm), ("s", os_)):
            for kk in ("shops", "building_name", "floor_any"):
                tot[src][kk] += n(r[kk])
t = tot
body.append(["**都心 4 地点**", int(t["o"]["shops"]), pc(t["o"]["building_name"], t["o"]["shops"]), pc(t["o"]["floor_any"], t["o"]["shops"]),
             int(t["f"]["shops"]), pc(t["f"]["building_name"], t["f"]["shops"]), pc(t["f"]["floor_any"], t["f"]["shops"]),
             pc(t["om"]["building_name"], t["om"]["shops"]), pc(t["om"]["floor_any"], t["om"]["shops"]),
             int(t["p"]["shops"]), pc(t["p"]["building_name"], t["p"]["shops"]), pc(t["p"]["floor_any"], t["p"]["shops"]),
             int(t["s"]["shops"]), pc(t["s"]["floor_any"], t["s"]["shops"])])
table(["地点", "Overture 件数", "ビル名", "階", "FSQ 件数", "ビル名", "階", "突き合わせ: ビル名", "突き合わせ: 階",
       "許可 件数", "ビル名", "階", "OSM 件数", "階"], body)

# Q2
q2 = defaultdict(dict)
for r in rows("q2_groups"):
    if r["label"] in ("address", "footprint"):
        q2[r["point"]][(r["src"], r["label"])] = r
body = []
for p in ORDER:
    line = [LABEL[p]]
    for lab in ("address", "footprint"):
        r = q2[p][("overture", lab)]
        g5 = n(r["g_5-9"]) + n(r["g_10+"])
        s5 = n(r["s_5-9"]) + n(r["s_10+"])
        line += [int(n(r["shops"])), int(n(r["groups"])), f"{int(n(r['g_1']))} / {int(n(r['g_2']))} / {int(n(r['g_3-4']))} / {int(n(r['g_5-9']))} / {int(n(r['g_10+']))}",
                 int(g5), pc(s5, n(r["shops"])), r["median_shops_per_shop"]]
    body.append(line)
table(["地点", "番地: 店", "建物", "1 / 2 / 3-4 / 5-9 / 10+ 軒の建物", "5 軒以上", "5 軒以上に入る店", "店から見た中央値",
       "形: 店", "建物", "1 / 2 / 3-4 / 5-9 / 10+ 軒の建物", "5 軒以上", "5 軒以上に入る店", "店から見た中央値"], body)

# Q3
body = []
for r in rows("q3_names"):
    if r["buildings"] in ("all", "5+"):
        body.append([LABEL[r["point"]], "飲食の店が入る建物" if r["buildings"] == "all" else "5 軒以上", int(n(r["n"])),
                     pc(n(r["osm_name"]), n(r["n"])), pc(n(r["addr_name"]), n(r["n"])), pc(n(r["either"]), n(r["n"])),
                     pc(n(r["either_shops"]), n(r["shops"])), pc(n(r["levels_known"]), n(r["n"]))])
table(["地点", "建物", "棟", "OSM の名前", "店の住所から", "どちらか", "どちらか (店の数で)", "階数が分かる"], body)

# Q4
body = []
for r in rows("q4_inference"):
    if r["offset_m"] == "0.0":
        continue
    body.append([LABEL[r["point"]], int(n(r["offset_m"])), f"{n(r['sb1']):.0f}%", f"{n(r['sb3']):.0f}%", f"{n(r['s3']):.0f}%",
                 f"{n(r['s10']):.0f}%", r["board3_shopbld_median"], f"{n(r['sL']):.0f}%", f"{n(r['one_bld']):.0f}%",
                 r["shop_blds_in_circle_median"]])
table(["地点", "ずれ (m)", "建物 1 番目", "建物 3 つまで", "店 3 軒まで", "店 10 軒まで", "3 棟の案内板の長さ (中央値)",
       "同じ長さの近い店", "建物を言い切れる", "誤差の円の中の店のある建物 (中央値)"], body)
