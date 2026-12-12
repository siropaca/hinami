"""Extract the Japan bbox of a mirrored FSQ OS Places release (Source Cooperative, keyless)."""
import re
import sys
import time

import duckdb

listing, out = sys.argv[1], sys.argv[2]
xml = open(listing).read()
keys = [k for k in re.findall(r"<Key>([^<]+)</Key>", xml) if k.endswith(".parquet")]
urls = [f"https://data.source.coop/fused/{k}" for k in keys]
print(len(urls), "files")
c = duckdb.connect()
c.execute("INSTALL httpfs; LOAD httpfs;")
t = time.time()
c.execute(f"""
COPY (
  SELECT fsq_place_id, name, latitude, longitude, address, locality, region, postcode,
         country, date_created, date_refreshed, date_closed, fsq_category_ids, fsq_category_labels
  FROM read_parquet({urls!r})
  WHERE longitude BETWEEN 122 AND 154 AND latitude BETWEEN 20 AND 46
) TO '{out}' (FORMAT parquet)
""")
print("done", round(time.time() - t), "s")
