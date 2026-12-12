"""Build the Overpass QL query for OSM food & drink POIs around the study points.

Usage:
  python osm_fetch.py points.csv [--all-named] > q.txt
  curl -s -A hinami-research --data-urlencode "data@q.txt" https://overpass-api.de/api/interpreter > osm_points.json

One request covers every point (radius 650 m). Closed shops that mappers kept with a
lifecycle prefix (disused:, was:, ...) are included so they can be counted.
"""
import csv
import sys

AMENITY = "restaurant|cafe|bar|pub|fast_food|ice_cream|food_court|biergarten"
SHOP = "bakery|alcohol|wine|beverages|confectionery|pastry|coffee|tea|deli|convenience|supermarket|butcher|seafood|cheese|chocolate"
LIFECYCLE = "disused|was|abandoned|closed|demolished|removed|razed"


def build_query(points: list[dict], all_named: bool = False) -> str:
    """Build an Overpass QL query covering every point with a 650 m radius.

    With all_named, fetch every named amenity/shop/craft/tourism/leisure/office object
    (with edit metadata), so matching does not depend on how mappers tagged a shop.
    """
    parts = []
    for p in points:
        around = f"(around:650,{p['lat']},{p['lon']})"
        if all_named:
            parts.append(f'nwr["name"][~"^(amenity|shop|craft|tourism|leisure|office)$"~"."]{around};')
            parts.append(f'nwr[~"^({LIFECYCLE}):(amenity|shop)$"~"."]{around};')
            continue
        parts.append(f'nwr["amenity"~"^({AMENITY})$"]{around};')
        parts.append(f'nwr["shop"~"^({SHOP})$"]{around};')
        parts.append(f'nwr[~"^({LIFECYCLE}):(amenity|shop)$"~"."]{around};')
    out = "out center meta;" if all_named else "out center tags;"
    return "[out:json][timeout:120];(" + "".join(parts) + ");" + out


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as f:
        print(build_query(list(csv.DictReader(f)), all_named="--all-named" in sys.argv))
