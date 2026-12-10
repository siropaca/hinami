"""Show, for a random sample of unmatched permits, the closest Overture names by bigram overlap (for manual checking)."""
import csv
import random
import sys

spike_dir, overture_path, tsv, lat, lon, radius, n = sys.argv[1:8]
sys.path.insert(0, spike_dir)
sys.path.insert(0, sys.argv[8])
import analyze as A  # noqa: E402
import permit_ruler_lib as L  # noqa: E402

rows = list(csv.reader(open(tsv, encoding="utf-8"), delimiter="\t"))[1:]
ov = L.load_overture_area(overture_path, float(lat), float(lon), float(radius))
random.seed(5)
un = [r for r in rows if r[6] == ""]
for r in random.sample(un, min(int(n), len(un))):
    names = A.name_variants([r[1]])
    scored = []
    for it in ov:
        best = 0.0
        for x in names:
            for y in it["names"]:
                best = max(best, A.dice(L.core(x), L.core(y)))
        scored.append((best, it["name"]))
    scored.sort(reverse=True)
    print(r[1], "|", r[4][-30:], "||", " / ".join(f"{s:.2f}:{nm}" for s, nm in scored[:3]))
