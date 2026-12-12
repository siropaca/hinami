"""Print random samples of permits that FSQ (open) matches but Overture does not, to eyeball match quality.

Usage: SPIKE_DIR=<spike/places> python -I fsq_permit_samples.py <lib_dir> <jp_work_dir> <fsq.parquet> <overture.parquet> <out.tsv>
"""
import random
import sys

lib_dir, work, fsq_path, ov_path, out = sys.argv[1:6]
sys.argv = [sys.argv[0], lib_dir, work, fsq_path, ov_path]
sys.path.insert(0, lib_dir)
sys.path.insert(0, __import__("os").path.dirname(__file__))
import permit_ruler_lib as R  # noqa: E402

R.work = work
src = open(__import__("os").path.join(__import__("os").path.dirname(__file__), "fsq_permit_ruler.py")).read()
load_fsq_area = None
ns: dict = {}
exec(src.split("points = A.load_points")[0], ns)  # reuse load_fsq_area without running the measurement
load_fsq_area = ns["load_fsq_area"]
rows = []
for name, permits, center, radius in [
    ("obuse_town", R.nagano_obuse(), (36.6992135, 138.3130351), 4000),
    ("kichijoji", R.tokyo_kichijoji(), (35.70305, 139.57990), 1500),
]:
    ov = R.load_overture_area(ov_path, center[0], center[1], radius)
    fsq = load_fsq_area(center[0], center[1], radius, True)
    for s in permits:
        s = dict(s, phone="")
        m_ov, _ = R.match(s, ov, None)
        m_f, _ = R.match(s, fsq, None)
        if m_f is not None and m_ov is None:
            rows.append((name, s["name"], m_f["name"], s["first"]))
random.seed(1)
sample = random.sample(rows, min(60, len(rows)))
with open(out, "w", encoding="utf-8") as f:
    f.write("area\tpermit\tfsq\tfirst\n")
    for r in sample:
        f.write("\t".join(map(str, r)) + "\n")
print(len(rows), "fsq-only matches; wrote", len(sample))
