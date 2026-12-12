"""Extract Overture Maps places inside a Japan bounding box to a local parquet file.

Usage: python overture_extract_jp.py <release> <out.parquet>
Reads the public Overture S3 bucket anonymously (no account needed).
"""
import sys
import time

import duckdb


def main(release: str, out_path: str) -> None:
    """Copy places in the Japan bbox (lon 122-154, lat 20-46) to out_path."""
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    src = f"s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*.parquet"
    t0 = time.time()
    con.execute(
        f"""
        COPY (
          SELECT id, confidence, operating_status, basic_category, taxonomy,
                 names, brand, addresses, sources, websites, phones,
                 (bbox.xmin + bbox.xmax) / 2 AS lon, (bbox.ymin + bbox.ymax) / 2 AS lat
          FROM read_parquet('{src}')
          WHERE bbox.xmin BETWEEN 122 AND 154 AND bbox.ymin BETWEEN 20 AND 46
        ) TO '{out_path}' (FORMAT parquet, COMPRESSION zstd)
        """
    )
    n = con.execute(f"SELECT count(*) FROM read_parquet('{out_path}')").fetchone()[0]
    print(f"rows={n} seconds={time.time() - t0:.0f}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
