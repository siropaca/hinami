"""Measure the size and speed of an on-device name search index for Japanese food & drink places.

Usage: python fts_size.py <overture_jp.parquet> <work_dir>
Builds SQLite databases from Overture's Japanese food & drink places:
  base.db     table only (id, name, address, category, lat, lon)
  trigram.db  table + FTS5 trigram index on name and address
  bigram.db   table + FTS5 index on name bigrams (built in Python, so 2-character names are searchable)
and times a few queries. Prints a small report; the databases stay in work_dir.
"""
import os
import sqlite3
import unicodedata
import sys
import time

import duckdb

QUERIES_3PLUS = ["ラーメン", "恵比寿", "珈琲", "すし", "居酒屋", "蕎麦"]
QUERIES_2 = ["松屋", "鼎", "鮨"]


def build(parquet: str, work: str) -> list[tuple]:
    """Read the Japanese food & drink rows from the Overture extract."""
    con = duckdb.connect()
    return con.execute(
        f"""
        SELECT id, names.primary,
               coalesce(addresses[1].region, '') || coalesce(addresses[1].locality, '') || coalesce(addresses[1].freeform, ''),
               taxonomy.primary, round(lat, 6), round(lon, 6)
        FROM read_parquet('{parquet}')
        WHERE addresses[1].country = 'JP' AND taxonomy.hierarchy[1] = 'food_and_drink'
          AND taxonomy.primary <> 'internet_cafe' AND names.primary IS NOT NULL
        """
    ).fetchall()


def make_db(path: str, rows: list[tuple], fts: bool) -> None:
    """Create one SQLite database, optionally with an FTS5 trigram index."""
    if os.path.exists(path):
        os.remove(path)
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE place (rowid INTEGER PRIMARY KEY, id TEXT, name TEXT, address TEXT, category TEXT, lat REAL, lon REAL)")
    db.executemany("INSERT INTO place (id, name, address, category, lat, lon) VALUES (?,?,?,?,?,?)", rows)
    if fts:
        db.execute("CREATE VIRTUAL TABLE place_fts USING fts5(name, address, content='place', content_rowid='rowid', tokenize='trigram')")
        db.execute("INSERT INTO place_fts (rowid, name, address) SELECT rowid, name, address FROM place")
        db.execute("INSERT INTO place_fts (place_fts) VALUES ('optimize')")
    db.commit()
    db.execute("VACUUM")
    db.close()


def name_bigrams(name: str) -> str:
    """Normalize a name and return its overlapping character bigrams, space separated."""
    s = "".join(c for c in unicodedata.normalize("NFKC", name or "").lower() if c.isalnum())
    if len(s) < 2:
        return s
    return " ".join(s[i:i + 2] for i in range(len(s) - 1))


def make_bigram_db(path: str, rows: list[tuple]) -> None:
    """Create a database whose FTS5 index holds name bigrams as tokens (unicode61 tokenizer)."""
    if os.path.exists(path):
        os.remove(path)
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE place (rowid INTEGER PRIMARY KEY, id TEXT, name TEXT, address TEXT, category TEXT, lat REAL, lon REAL)")
    db.executemany("INSERT INTO place (id, name, address, category, lat, lon) VALUES (?,?,?,?,?,?)", rows)
    db.execute("CREATE VIRTUAL TABLE name_bi USING fts5(bi, tokenize='unicode61 remove_diacritics 0')")
    db.executemany("INSERT INTO name_bi (rowid, bi) VALUES (?, ?)",
                   ((i + 1, name_bigrams(r[1])) for i, r in enumerate(rows)))
    db.execute("INSERT INTO name_bi (name_bi) VALUES ('optimize')")
    db.commit()
    db.execute("VACUUM")
    db.close()


def timed(db: sqlite3.Connection, sql: str, arg: str) -> tuple[int, float]:
    """Run a query and return (row count, milliseconds)."""
    t0 = time.perf_counter()
    n = len(db.execute(sql, (arg,)).fetchall())
    return n, (time.perf_counter() - t0) * 1000


def main(parquet: str, work: str) -> None:
    """Build both databases and report sizes and query times."""
    os.makedirs(work, exist_ok=True)
    rows = build(parquet, work)
    print(f"rows={len(rows)}")
    base, tri = os.path.join(work, "base.db"), os.path.join(work, "trigram.db")
    make_db(base, rows, fts=False)
    make_db(tri, rows, fts=True)
    bi = os.path.join(work, "bigram.db")
    make_bigram_db(bi, rows)
    print(f"base.db={os.path.getsize(base) / 1e6:.0f}MB trigram.db={os.path.getsize(tri) / 1e6:.0f}MB "
          f"bigram.db={os.path.getsize(bi) / 1e6:.0f}MB")
    db = sqlite3.connect(tri)
    for q in QUERIES_3PLUS:
        n, ms = timed(db, "SELECT rowid FROM place_fts WHERE name MATCH ? LIMIT 1000000", f'"{q}"')
        print(f"fts MATCH {q}: rows={n} {ms:.1f}ms")
    for q in QUERIES_2:
        n, ms = timed(db, "SELECT rowid FROM place WHERE name LIKE ?", f"%{q}%")
        print(f"table LIKE {q} (2 chars, full scan): rows={n} {ms:.1f}ms")
    dbb = sqlite3.connect(bi)
    for q in QUERIES_3PLUS + QUERIES_2:
        phrase = name_bigrams(q)
        n, ms = timed(dbb, "SELECT rowid FROM name_bi WHERE bi MATCH ? LIMIT 1000000", f'"{phrase}"')
        print(f"bigram MATCH {q}: rows={n} {ms:.1f}ms")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
