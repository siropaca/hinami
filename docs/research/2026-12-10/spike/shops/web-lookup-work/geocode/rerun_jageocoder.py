"""Re-query the jageocoder demo for the given rows (1 request per second).

Usage: python rerun_jageocoder.py <in.csv> <out.jsonl>
"""
import csv
import json
import subprocess
import sys
import time
import urllib.parse


def main(src: str, out: str) -> None:
    """Geocode each address and write JSON lines."""
    rows = list(csv.DictReader(open(src, encoding="utf-8")))
    with open(out, "w") as f:
        for r in rows:
            t0 = time.time()
            body = subprocess.run(
                ["curl", "-s", "-m", "30", "-A", "hinami-research (address geocoding accuracy test)",
                 "https://jageocoder.info-proto.com/geocode?addr=" + urllib.parse.quote(r["address"])],
                capture_output=True, stdin=subprocess.DEVNULL).stdout
            f.write(json.dumps({"id": r["id"], "ms": int((time.time() - t0) * 1000), "res": json.loads(body)[:3]}, ensure_ascii=False) + "\n")
            f.flush()
            time.sleep(1.0)
    print("done", len(rows))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
