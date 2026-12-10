"""Share-URL match potential: Overture JP food places whose website points to a listing site."""
import sys, duckdb
con = duckdb.connect()
con.sql(f"""create table f as select id, websites from read_parquet('{sys.argv[1]}')
where taxonomy.hierarchy[1]='food_and_drink' and addresses[1].country='JP'""")
for dom in ["tabelog.com", "hotpepper.jp", "gnavi.co.jp", "instagram.com", "retty.me", "google.com/maps|goo.gl|g.page", "facebook.com"]:
    pats = " or ".join(f"w ilike '%{d}%'" for d in dom.split("|"))
    n = con.sql(f"select count(distinct id) from (select id, unnest(websites) w from f) where {pats}").fetchall()[0][0]
    print(dom, n, f"{100*n/822600:.2f}%")
