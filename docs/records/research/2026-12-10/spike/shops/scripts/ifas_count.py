"""Count food business permit open data rows (MHLW ifas) per municipality and near points."""
import csv, math, sys, collections, datetime

def hav(lat1, lon1, lat2, lon2):
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*r*math.asin(math.sqrt(a))

def load(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))

points = {}
with open(sys.argv[1], encoding='utf-8') as f:
    for r in csv.DictReader(f):
        points[r['point']] = (float(r['lat']), float(r['lon']))

for path in sys.argv[2:]:
    rows = load(path)
    kinds = collections.Counter(r['営業の種類'] for r in rows)
    resto = [r for r in rows if r['営業の種類'].startswith('①')]
    closed = sum(1 for r in resto if r['廃業年月日'])
    withll = sum(1 for r in resto if r['緯度'] and r['経度'])
    dates = sorted(r['初回許可年月日'] or r['許可年月日'] for r in resto if (r['初回許可年月日'] or r['許可年月日']))
    shinsei = collections.Counter(r['申請区分'] for r in rows)
    print(f"== {path}: rows={len(rows)} restaurant(①)={len(resto)} closed={closed} with_latlon={withll}")
    print("   date range (first permit):", dates[:1], dates[-1:])
    print("   kinds top:", kinds.most_common(8))
    print("   申請区分:", shinsei.most_common())
    # year histogram of 許可年月日
    yh = collections.Counter((r['許可年月日'] or '')[:4] for r in resto)
    print("   許可年 histogram:", sorted(yh.items()))
    for name, (lat, lon) in points.items():
        n = 0; nopen = 0
        for r in resto:
            try:
                d = hav(lat, lon, float(r['緯度']), float(r['経度']))
            except ValueError:
                continue
            if d <= 500:
                n += 1
                if not r['廃業年月日']:
                    nopen += 1
        if n:
            print(f"   within 500m of {name}: {n} (open {nopen})")
