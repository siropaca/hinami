"""Geocode the sample with two public, key-less endpoints, slowly (about 1 request per second each).

Usage: python public_geocoders.py <sample.csv> <out_dir>
- GSI address search (used by 地理院地図): https://msearch.gsi.go.jp/address-search/AddressSearch?q=
- jageocoder demo server (allowed for performance evaluation): https://jageocoder.info-proto.com/geocode?addr=
"""
import csv
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request

UA = {"User-Agent": "hinami-research (address geocoding accuracy test)"}


def get_json(url: str):
    """GET a URL and parse JSON; returns (data, elapsed_ms)."""
    t0 = time.time()
    out = subprocess.run(["curl", "-s", "-m", "30", "-A", UA["User-Agent"], url], capture_output=True, check=True).stdout
    data = json.loads(out.decode("utf-8"))
    return data, int((time.time() - t0) * 1000)


def main(src: str, out_dir: str) -> None:
    """Query both services for each address and write JSON lines."""
    rows = list(csv.DictReader(open(src, encoding="utf-8")))
    with open(f"{out_dir}/out_gsi.jsonl", "w") as fg, open(f"{out_dir}/out_jageocoder.jsonl", "w") as fj:
        for r in rows:
            q = urllib.parse.quote(r["address"])
            try:
                d, ms = get_json(f"https://msearch.gsi.go.jp/address-search/AddressSearch?q={q}")
                fg.write(json.dumps({"id": r["id"], "ms": ms, "res": d[:3]}, ensure_ascii=False) + "\n")
            except Exception as e:  # noqa: BLE001 - record and continue
                fg.write(json.dumps({"id": r["id"], "error": str(e)}) + "\n")
            time.sleep(1.0)
            try:
                d, ms = get_json(f"https://jageocoder.info-proto.com/geocode?addr={q}")
                fj.write(json.dumps({"id": r["id"], "ms": ms, "res": d[:3]}, ensure_ascii=False) + "\n")
            except Exception as e:  # noqa: BLE001
                fj.write(json.dumps({"id": r["id"], "error": str(e)}) + "\n")
            time.sleep(1.0)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
