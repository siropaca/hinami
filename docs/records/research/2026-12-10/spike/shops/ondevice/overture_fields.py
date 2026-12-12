"""Measure how many Japanese food places in Overture carry phone, address, website."""
import sys
import duckdb

path = sys.argv[1]
con = duckdb.connect()
con.sql(f"""
create table f as
select id, confidence, names.primary as name, addresses, phones, websites, lon, lat,
       sources[1].dataset as src
from read_parquet('{path}')
where taxonomy.hierarchy[1] = 'food_and_drink'
  and addresses[1].country = 'JP'
""")
print("total", con.sql("select count(*) from f").fetchall())
print(con.sql("""
select src, count(*) n,
  round(100.0*avg(case when len(phones)>0 then 1 else 0 end),1) as pct_phone,
  round(100.0*avg(case when addresses[1].freeform is not null and addresses[1].freeform<>'' then 1 else 0 end),1) as pct_addr,
  round(100.0*avg(case when len(websites)>0 then 1 else 0 end),1) as pct_web
from f group by src order by n desc
"""))
print(con.sql("""
select
  round(100.0*avg(case when len(phones)>0 then 1 else 0 end),1) as pct_phone,
  round(100.0*avg(case when addresses[1].freeform is not null and addresses[1].freeform<>'' then 1 else 0 end),1) as pct_addr,
  round(100.0*avg(case when len(websites)>0 then 1 else 0 end),1) as pct_web
from f
"""))
# phone format samples and uniqueness
con.sql("""
create table ph as
select id, name, regexp_replace(unnest(phones), '[^0-9+]', '', 'g') as p from f where len(phones)>0
""")
con.sql("""
create table ph2 as select id, name,
  case when p like '+81%' then '0' || substr(p, 4) else p end as p from ph
""")
print("phone rows", con.sql("select count(*), count(distinct p) from ph2").fetchall())
print(con.sql("""
select cnt, count(*) as phones from (select p, count(distinct id) cnt from ph2 group by p) group by cnt order by cnt limit 8
"""))
print(con.sql("select p from ph2 using sample 8"))
# website domains
print(con.sql("""
select regexp_extract(w, 'https?://(www\\.)?([^/]+)', 2) as dom, count(*) n
from (select unnest(websites) w from f) group by dom order by n desc limit 25
"""))
