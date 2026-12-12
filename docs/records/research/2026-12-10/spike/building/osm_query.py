"""Build the Overpass QL query for OSM buildings and food & drink POIs around the study points.

Usage:
  python osm_query.py points.csv > q.txt
  curl -s -A hinami-research --data-urlencode "data@q.txt" https://overpass-api.de/api/interpreter > osm.json

Buildings (ways and relations, with geometry) within 550 m, food & drink POIs within 400 m
(with all tags, so addr:floor / level / addr:housenumber can be read).
"""
import csv
import sys

AMENITY = "restaurant|cafe|bar|pub|fast_food|ice_cream|food_court|biergarten"
SHOP = "bakery|pastry|confectionery|coffee|tea|deli|chocolate|mall|department_store"


def build_query(points: list[dict]) -> str:
    """Return one Overpass QL query covering every point."""
    b, f = [], []
    for p in points:
        lat, lon = p["lat"], p["lon"]
        b.append(f'way["building"](around:550,{lat},{lon});relation["building"](around:550,{lat},{lon});')
        f.append(f'nwr["amenity"~"^({AMENITY})$"](around:400,{lat},{lon});')
        f.append(f'nwr["shop"~"^({SHOP})$"](around:400,{lat},{lon});')
    return (
        "[out:json][timeout:180];"
        "(" + "".join(b) + ");out geom tags;"
        "(" + "".join(f) + ");out center tags;"
    )


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as fh:
        print(build_query(list(csv.DictReader(fh))))
