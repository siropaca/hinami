"""Summarize OSM notes: how many, how many closed, how fast, how many are about shops."""
import json, sys, statistics, datetime as dt, re
def p(s): return dt.datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S")
for f in sys.argv[1:]:
    d = json.load(open(f))["features"]
    n = len(d); closed = [x for x in d if x["properties"]["status"] == "closed"]
    days = [(p(x["properties"]["closed_at"]) - p(x["properties"]["date_created"])).days for x in closed]
    anon = sum(1 for x in d if not x["properties"]["comments"] or "user" not in x["properties"]["comments"][0])
    shopre = re.compile(r"(店|レストラン|カフェ|居酒屋|ラーメン|バー|restaurant|cafe|café|bar|shop|閉店|closed|新規|開店|移転)", re.I)
    shop = [x for x in d if x["properties"]["comments"] and shopre.search(x["properties"]["comments"][0].get("text", ""))]
    shop_closed = [x for x in shop if x["properties"]["status"] == "closed"]
    apps = {}
    for x in d:
        t = x["properties"]["comments"][0].get("text", "") if x["properties"]["comments"] else ""
        for k in ["StreetComplete", "organicmaps", "Organic Maps", "MAPS.ME", "mapsme", "OsmAnd", "Every Door", "CoMaps", "Go Map", "Vespucci"]:
            if k.lower() in t.lower(): apps[k] = apps.get(k, 0) + 1
    since = [x for x in d if p(x["properties"]["date_created"]).year >= 2023]
    since_closed = [x for x in since if x["properties"]["status"] == "closed"]
    print(f, "notes", n, "closed", len(closed), f"{100*len(closed)/max(n,1):.0f}%",
          "median_days_to_close", statistics.median(days) if days else None,
          "anon_open", anon, "shop_related", len(shop), "shop_closed", len(shop_closed),
          "since2023", len(since), "since2023_closed", len(since_closed), "apps", apps)
