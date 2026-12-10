"""Extract Overture buildings around the study points to a local parquet file.

Usage: python overture_buildings.py <points.csv> <release> <out.parquet> [radius_m]
Reads the public Overture S3 bucket anonymously (no account needed). Geometry is kept as WKT.
"""
import csv
import math
import sys
import time

import duckdb


def main(points_path: str, release: str, out_path: str, radius: float) -> None:
    """Copy buildings whose bbox falls in a square of +-radius around each point."""
    with open(points_path, encoding="utf-8") as f:
        points = list(csv.DictReader(f))
    con = duckdb.connect()
    con.execute("LOAD httpfs; LOAD spatial; SET s3_region='us-west-2';")
    src = f"s3://overturemaps-us-west-2/release/{release}/theme=buildings/type=building/*.parquet"
    conds = []
    for p in points:
        lat, lon = float(p["lat"]), float(p["lon"])
        dlat = radius / 110_540.0
        dlon = radius / (111_320.0 * math.cos(math.radians(lat)))
        conds.append(
            f"(bbox.xmin BETWEEN {lon - dlon} AND {lon + dlon} AND bbox.ymin BETWEEN {lat - dlat} AND {lat + dlat})"
        )
    t0 = time.time()
    con.execute(
        f"""
        COPY (
          SELECT id, names, subtype, class, height, num_floors, num_floors_underground, level,
                 has_parts, is_underground, sources, ST_AsText(geometry) AS wkt,
                 bbox.xmin AS xmin, bbox.ymin AS ymin, bbox.xmax AS xmax, bbox.ymax AS ymax
          FROM read_parquet('{src}', hive_partitioning=false)
          WHERE bbox.xmin BETWEEN 139.4 AND 139.9 AND bbox.ymin BETWEEN 35.5 AND 35.8 AND ({' OR '.join(conds)})
        ) TO '{out_path}' (FORMAT parquet, COMPRESSION zstd)
        """
    )
    n = con.execute(f"SELECT count(*) FROM read_parquet('{out_path}')").fetchone()[0]
    print(f"rows={n} seconds={time.time() - t0:.0f}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 500.0)
